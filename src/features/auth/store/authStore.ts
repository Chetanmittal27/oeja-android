import { create } from "zustand";
import type { AccountRole, OejaUser } from "@/types/user";
import { env } from "@/config/env";
import { maskPhone } from "@/security/privacy";
import { resetSessionData } from "@/store/sessionReset";
import { logger } from "@/security/logger";
import {
  activateLegacySession, activateModernSession, awaitSessionCleanup, endStoredSession, flushPendingLogout,
  invalidateAuthSession, refreshModernSession, revokeModernSession, setSessionExpiredHandler, tokenStore
} from "@/services/api/apiClient";
import { toApiError, type ApiError, type FieldErrors } from "@/services/api/apiError";
import {
  fetchPatientProfile, isChallengeDead, loginWithEmail, parsePhoneSession, startPatientChallenge, startStaffChallenge, verifyStaffOtp,
  type PhoneSession
} from "@/features/auth/services/authService";
import { staffChallenge } from "@/features/auth/services/staffChallenge";

export type EmailSignInResult =
  | { ok: true }
  /** Staff account: the password was accepted and an SMS code was sent. Open the code screen. */
  | { ok: false; reason: "staff_otp_required"; message: string; fieldErrors?: FieldErrors }
  | {
      ok: false;
      /** `superseded`: the user signed out (or started another sign-in) meanwhile; show nothing. */
      reason: "error" | "two_factor" | "unsupported_role" | "account_status" | "superseded" | "challenge_ended";
      message: string;
      fieldErrors?: FieldErrors;
      retryAfterMs?: number;
    };

/** Backend roles this app version can open. Everything else is refused, never shown the patient app. */
const SUPPORTED_ROLES: Record<string, AccountRole> = { patient: "patient" };
const normalizeRole = (raw: string): AccountRole | null => SUPPORTED_ROLES[raw.trim().toLowerCase()] ?? null;
/**
 * Roles that may enter after the SMS-code (two-factor) step: staff, and patients too. Whether an account must
 * do two-factor is decided by the server (it answers the password step with STAFF_2FA_REQUIRED); this app
 * accepts the session for any of these roles once the code is verified.
 */
const STAFF_ROLES: Record<string, AccountRole> = { patient: "patient", doctor: "doctor", partner: "partner", volunteer: "volunteer", admin: "admin" };
const normalizeStaffRole = (raw: string): AccountRole | null => STAFF_ROLES[raw.trim().toLowerCase()] ?? null;

// Backend account statuses (verified in the web backend): Pending, Approved, Rejected. Only Approved may sign in.
function statusMessage(raw: string): string {
  const status = raw.trim().toLowerCase();
  if (status === "pending") return "Your account is still waiting for approval. You can sign in once it is approved.";
  if (status === "rejected") return "Your account application was not approved. Please contact support.";
  return "This account is not active. Please contact support.";
}
const isApproved = (raw: string) => raw.trim().toLowerCase() === "approved";

/** Incremented by every sign-in attempt and every sign-out; a stale async result is thrown away. */
let sessionEpoch = 0;

/** Forgets any real session (tokens, cookie session on the server, pending refreshes). Used before demo sessions and on sign-out. */
function endRealSession() {
  endStoredSession().catch(() => logger.warn("Could not clear stored session"));
}

const refused = (message: string, reason: "error" | "two_factor" | "unsupported_role" | "account_status" | "challenge_ended", fieldErrors?: FieldErrors): EmailSignInResult =>
  ({ ok: false, reason, message, fieldErrors });
const signInFailure = (error: ApiError): EmailSignInResult => ({
  ok: false,
  reason: "error",
  message: error.message,
  fieldErrors: error.fieldErrors,
  retryAfterMs: error.code === "OTP_COOLDOWN" || error.code === "OTP_RATE_LIMITED"
    ? error.retryAfterMs
    : error.code === "STAFF_RATE_LIMITED" ? error.retryAfterMs ?? STAFF_RATE_LIMIT_LOCK_MS : undefined,
});
/** The server's 429 for staff/patient sign-in carries no retry time; stop re-submitting (each try can count against its limit). */
const STAFF_RATE_LIMIT_LOCK_MS = 60 * 60 * 1000;
const superseded = (): EmailSignInResult => ({ ok: false, reason: "superseded", message: "" });
const displayName = (first: string, last: string) => `${first} ${last}`.replace(/\s+/g, " ").trim() || "Oeja User";

/** Role + status checks shared by every sign-in path. Returns a refusal, or null when the account may enter. */
function checkAccount(rawRole: string, rawStatus: string, staff = false): { role: AccountRole } | EmailSignInResult {
  const role = staff ? normalizeStaffRole(rawRole) : normalizeRole(rawRole);
  if (!role) return refused(staff ? "This app is for patients, doctors, partners, volunteers and admins only. Please use the correct portal for your account." : "This app is for patients only. Please use the correct app or portal for your account.", "unsupported_role");
  if (!isApproved(rawStatus)) return refused(statusMessage(rawStatus), "account_status");
  return { role };
}

/**
 * initializing   - app start: stored credentials are being verified (show a loading view, not the login).
 * ready          - the answer is known: signed in, or signed out.
 * restore_failed - verification could not finish (offline, timeout, 5xx...). Credentials are kept; offer Retry.
 */
export type AuthStatus = "initializing" | "ready" | "restore_failed";

interface AuthState {
  authStatus: AuthStatus;
  /** Readable reason shown with the Retry button when authStatus is "restore_failed". */
  restoreError: string | null;
  /** Verifies stored credentials on app start (safe to call again for Retry). Never throws. */
  restoreSession: () => Promise<void>;
  isAuthenticated: boolean;
  returnToSignIn: boolean;
  user: OejaUser | null;
  /** Real email + password sign-in. Never throws; the navigator reacts to the store on success. */
  signInWithEmail: (email: string, password: string) => Promise<EmailSignInResult>;
  /** Staff 2FA step 2: the SMS code. Uses the in-memory challenge. Never throws. */
  verifyStaffCode: (otp: string) => Promise<EmailSignInResult>;
  /** Drops the in-memory challenge and any code check still running (leaving the code screen). */
  cancelStaffChallenge: () => void;
  signOut: () => void;
}

const demoUser = (phone: string): OejaUser => ({
  id: "demo-user-001",
  name: "Sunita Sharma",
  // Data minimisation: the full number is never kept in app state.
  phone: maskPhone(phone),
  language: "en",
  role: "patient",
  isDemoUser: true
});

/** "priya.sharma@x.com" -> "Priya Sharma". Only used for the demo greeting. */
function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const words = local.split(/[._-]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return words.join(" ") || "Oeja User";
}

/** One restore at a time: React may run the startup effect twice in development. */
let restoring: Promise<void> | null = null;

export const useAuthStore = create<AuthState>((set, get) => ({
  authStatus: env.skipLogin ? "ready" : "initializing",
  restoreError: null,
  restoreSession: () => {
    restoring ??= runRestore(set, get).finally(() => { restoring = null; });
    return restoring;
  },
  isAuthenticated: env.skipLogin,
  returnToSignIn: false,
  user: env.skipLogin ? demoUser("9811000047") : null,
  verifyStaffCode: async (otp) => {
    const epoch = ++sessionEpoch;
    const token = staffChallenge.get();
    if (!token) return refused("Your code has expired. Please sign in again to get a new one.", "challenge_ended");
    const kind = staffChallenge.kind();
    const result = await runModernSignIn(set, epoch, () => verifyStaffOtp(token, otp, kind));
    // The challenge is single use: gone after a success, a refusal, or any answer that kills it.
    if (result.ok || (result.reason !== "error" && result.reason !== "superseded")) staffChallenge.clear();
    return result;
  },
  cancelStaffChallenge: () => {
    staffChallenge.clear();
    sessionEpoch += 1; // a code check still running is discarded (and its session revoked)
  },
  signInWithEmail: async (email, password) => {
    const epoch = ++sessionEpoch;
    const fail = refused;

    try {
      // Patients sign in with two-factor too: ask for the SMS code first. 401 means "not a patient account (or wrong
      // password)", so the normal sign-in below gives the right answer. A server without this route (404) falls back too.
      if (env.apiBaseUrl) {
        try {
          const challenge = await startPatientChallenge(email, password);
          if (epoch !== sessionEpoch) return superseded();
          staffChallenge.set(challenge.challengeToken, challenge.expiresIn, "patient");
          return { ok: false, reason: "staff_otp_required", message: "" };
        } catch (error) {
          if (epoch !== sessionEpoch) return superseded();
          const apiError = toApiError(error);
          const notPatient = apiError.code === "AUTH_INVALID" || apiError.kind === "unauthorized" || apiError.status === 404;
          if (!notPatient) {
            logger.warn("Patient two-factor start failed", { kind: apiError.kind, status: apiError.status, code: apiError.code });
            return signInFailure(apiError);
          }
        }
      }

      const result = await loginWithEmail(email, password);
      if (epoch !== sessionEpoch) return superseded();

      if (result.type === "two_factor_required") {
        // The password was just accepted. Ask the server for the SMS code. The password is not kept anywhere.
        const challenge = await startStaffChallenge(email, password);
        if (epoch !== sessionEpoch) return superseded();
        staffChallenge.set(challenge.challengeToken, challenge.expiresIn);
        return { ok: false, reason: "staff_otp_required", message: "" };
      }

      const { session } = result;
      const account = checkAccount(session.role, session.status);
      if (!("role" in account)) return account;
      const role = account.role;

      invalidateAuthSession(); // pending refreshes of an older session must not overwrite the new tokens
      try {
        await tokenStore.save(session.token, session.refreshToken);
      } catch {
        await tokenStore.clear().catch(() => undefined); // never leave half a session behind
        return fail("We couldn't securely save your sign-in on this device. Please try again.", "error");
      }

      if (epoch !== sessionEpoch) {
        await tokenStore.clear().catch(() => undefined); // signed out while the tokens were being saved
        return superseded();
      }

      activateLegacySession();
      set({ isAuthenticated: true, authStatus: "ready", restoreError: null, user: { id: session.id, name: displayName(session.firstName, session.lastName), language: "en", role, isDemoUser: false } });
      return { ok: true };
    } catch (error) {
      if (epoch !== sessionEpoch) return superseded();
      const apiError = toApiError(error);
      logger.warn("Email sign-in failed", { kind: apiError.kind, status: apiError.status });
      return signInFailure(apiError);
    }
  },
  signOut: () => {
    // Order matters: cancel anything in flight first, then wipe state, then the stored tokens.
    sessionEpoch += 1;
    staffChallenge.clear();
    endRealSession(); // cancels refreshes, deletes stored credentials, revokes a phone session on the server
    resetSessionData(); // clears bookings, scan details, family list and cached queries
    set({ isAuthenticated: false, returnToSignIn: get().user?.role === "patient", user: null, authStatus: "ready", restoreError: null });
  }
}));

type StoreSet = (partial: Partial<AuthState>) => void;
type StoreGet = () => AuthState;

/**
 * Tail of the modern (cookie) sign-in used by staff 2FA. `verify` performs the server call, after which
 * the server has created a session and set its cookie. Anything this app then refuses or abandons is revoked.
 */
async function runModernSignIn(
  set: StoreSet,
  epoch: number,
  verify: () => Promise<PhoneSession>
): Promise<EmailSignInResult> {
  let verified = false; // true once the server has created a session (and set its cookie)
  try {
    // A sign-out's server call must finish first, or its cookie-clearing reply could erase this new session.
    await awaitSessionCleanup();
    if (epoch !== sessionEpoch) return superseded();

    const session = await verify();
    verified = true;
    if (epoch !== sessionEpoch) { revokeModernSession(); return superseded(); }

    const account = checkAccount(session.role, session.status, true);
    if (!("role" in account)) { revokeModernSession(); return account; } // never keep a session this app refuses

    invalidateAuthSession(); // pending refreshes of an older session must not touch the new one
    try {
      await tokenStore.markModern(); // marker only: the access token stays in memory, the refresh token is a cookie
    } catch {
      await tokenStore.clear().catch(() => undefined);
      revokeModernSession();
      return refused("We couldn't securely save your sign-in on this device. Please try again.", "error");
    }
    if (epoch !== sessionEpoch) {
      await tokenStore.clear().catch(() => undefined);
      revokeModernSession();
      return superseded();
    }

    activateModernSession(session.accessToken);
    set({
      isAuthenticated: true, authStatus: "ready", restoreError: null,
      user: { id: session.id, name: displayName(session.firstName, session.lastName), language: "en", role: account.role, isDemoUser: false }
    });
    return { ok: true };
  } catch (error) {
    if (verified) revokeModernSession();
    if (epoch !== sessionEpoch) return superseded();
    const apiError = toApiError(error);
    logger.warn("Modern sign-in failed", { kind: apiError.kind, status: apiError.status, code: apiError.code });
    // A challenge the server has killed (locked, invalid account) cannot be retried: send the user back.
    return refused(apiError.message, isChallengeDead(apiError) ? "challenge_ended" : "error", apiError.fieldErrors);
  }
}

/**
 * App-start session check. Credentials are trusted only after the backend accepts them:
 *  - verified            -> signed in, user rebuilt from the server response (nothing but the stored tokens/marker persists);
 *  - confirmed invalid   -> credentials deleted, login screen;
 *  - anything temporary  -> credentials kept, "restore_failed" with Retry (no logout on offline/timeout/429/5xx).
 * Two kinds of stored session exist and are never mixed (see apiClient.SessionKind):
 *  - modern (phone OTP): verified by POST /auth/phone/refresh, which uses the HTTP-only cookie held by the
 *    native networking layer. Whether that cookie survives an app restart on a device is NOT yet tested.
 *  - legacy (email): verified by GET /patients/profile with the stored tokens.
 * Any sign-out or sign-in that happens meanwhile bumps `sessionEpoch`, and this function then stops
 * without touching state, so a slow check can never revive or wipe a newer session.
 */
async function runRestore(set: StoreSet, get: StoreGet): Promise<void> {
  if (get().isAuthenticated) { set({ authStatus: "ready" }); return; }
  const epoch = ++sessionEpoch;
  const stale = () => epoch !== sessionEpoch;
  set({ authStatus: "initializing", restoreError: null });

  const failed = (message: string) => { if (!stale()) set({ authStatus: "restore_failed", restoreError: message }); };
  const signedOut = () => { if (!stale()) set({ authStatus: "ready", restoreError: null, isAuthenticated: false, user: null }); };

  let kind: "legacy" | "modern" | null;
  let hasLegacyTokens: boolean;
  try {
    const [access, refresh, storedKind] = await Promise.all([tokenStore.getAccess(), tokenStore.getRefresh(), tokenStore.getKind()]);
    hasLegacyTokens = !!access || !!refresh;
    kind = storedKind ?? (hasLegacyTokens ? "legacy" : null); // no marker: a legacy session saved by an older build
  } catch {
    // Secure storage could not be read. Do not delete anything: it may work on retry.
    return failed("We couldn't read your saved sign-in on this device. Please try again.");
  }
  if (stale()) return;

  if (!kind) {
    flushPendingLogout(); // a sign-out whose server call failed earlier is retried now
    return signedOut();
  }

  if (!env.apiBaseUrl) {
    // Build without a server address: cannot verify, so do not sign in and do not delete the credentials.
    logger.warn("Session not restored: API base URL is not configured");
    return signedOut();
  }

  if (kind === "modern") return restoreModern(set, stale, failed, signedOut);
  return restoreLegacy(set, stale, failed, signedOut);
}

type RestoreHelpers = {
  stale: () => boolean;
  failed: (message: string) => void;
  signedOut: () => void;
};

async function restoreModern(set: StoreSet, stale: RestoreHelpers["stale"], failed: RestoreHelpers["failed"], signedOut: RestoreHelpers["signedOut"]) {
  await awaitSessionCleanup();
  if (stale()) return;
  const outcome = await refreshModernSession(); // single flight; the server rotates the cookie, so never run two
  if (stale()) return;

  if (outcome.kind === "unavailable") {
    logger.warn("Session restore failed", { kind: "modern", outcome: "unavailable" });
    return failed("We couldn't verify your session. Please check your connection and try again.");
  }
  if (outcome.kind === "invalid") {
    // 401: the cookie is missing, expired or revoked (the server also clears it). Remove the marker.
    logger.warn("Session restore failed", { kind: "modern", outcome: "invalid" });
    await tokenStore.clear().catch(() => logger.warn("Could not clear stored session"));
    invalidateAuthSession();
    return signedOut();
  }

  let session: PhoneSession;
  try {
    session = parsePhoneSession({ user: outcome.user, accessToken: outcome.token });
  } catch {
    return failed("We received an unexpected response from the server. Please try again.");
  }
  // Any role the app supports may restore through the cookie session; the server already enforced status and 2FA (mfa).
  const asPatient = checkAccount(session.role, session.status);
  const account = "role" in asPatient ? asPatient : checkAccount(session.role, session.status, true);
  if (!("role" in account)) {
    // The server issued a session this app cannot use: end it for good.
    endStoredSession().catch(() => undefined);
    return signedOut();
  }
  activateModernSession(session.accessToken);
  set({
    isAuthenticated: true, authStatus: "ready", restoreError: null,
    user: { id: session.id, name: displayName(session.firstName, session.lastName), language: "en", role: account.role, isDemoUser: false }
  });
}

async function restoreLegacy(set: StoreSet, stale: RestoreHelpers["stale"], failed: RestoreHelpers["failed"], signedOut: RestoreHelpers["signedOut"]) {
  activateLegacySession();
  try {
    const patient = await fetchPatientProfile();
    if (stale()) return;
    // Route is protected by authorizeRoles('Patient'), so a 200 proves the role.
    set({ isAuthenticated: true, authStatus: "ready", restoreError: null, user: { id: patient.id, name: displayName(patient.firstName, patient.lastName), language: "en", role: "patient", isDemoUser: false } });
  } catch (error) {
    if (stale()) return;
    const apiError = toApiError(error);
    logger.warn("Session restore failed", { kind: apiError.kind, status: apiError.status });
    if (apiError.kind === "unauthorized" || apiError.kind === "forbidden") {
      // The server rejected the session (or this is not a patient account): remove it.
      await tokenStore.clear().catch(() => logger.warn("Could not clear stored session"));
      invalidateAuthSession();
      return signedOut();
    }
    failed(apiError.message);
  }
}

// The API client reports an expired session through this hook (it cannot import the store itself).
setSessionExpiredHandler(() => useAuthStore.getState().signOut());
