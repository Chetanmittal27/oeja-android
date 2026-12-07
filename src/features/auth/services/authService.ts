import { env } from "@/config/env";
import { api } from "@/services/api/apiClient";
import { ApiError, toApiError } from "@/services/api/apiError";

const nonEmpty = (value: unknown): value is string => typeof value === "string" && value.trim().length > 0;

/* ------------------------------------------------------------------------------------------------
 * Shared pieces of the modern (cookie) session: OTP error wording and the session response parser.
 * Direct mobile-number OTP login was removed from the app; the backend endpoints /auth/phone/otp/send and
 * /auth/phone/otp/verify still exist and are intentionally not called. Staff 2FA (below) reuses these helpers.
 * Backend error codes: 400 OTP_INVALID | VALIDATION_ERROR, 401 AUTH_INVALID, 429 OTP_COOLDOWN (30 s) |
 * OTP_RATE_LIMITED | OTP_LOCKED (15 min) with `retryAfter` in ms. The 429 `message` is just the code, so
 * messages are chosen here, never taken from the server. Never log OTPs, phone numbers or tokens.
 * ---------------------------------------------------------------------------------------------- */

export const SIGN_IN_CODE_COOLDOWN_MS = 30_000;
const seconds = (ms?: number) => (ms ? Math.max(1, Math.ceil(ms / 1000)) : undefined);
const waitText = (ms?: number) => {
  const s = seconds(ms);
  if (!s) return "a little while";
  if (s < 90) return `${s} seconds`;
  return `${Math.ceil(s / 60)} minutes`;
};

function otpAuthError(error: ApiError): ApiError {
  const { code, kind, status, retryAfterMs } = error;
  const make = (message: string) => new ApiError(kind, message, status, undefined, code, retryAfterMs);
  switch (code) {
    case "OTP_COOLDOWN": {
      const delay = retryAfterMs ?? SIGN_IN_CODE_COOLDOWN_MS;
      return new ApiError(kind, `Please wait ${waitText(delay)} before asking for another code.`, status, undefined, code, delay);
    }
    case "OTP_RATE_LIMITED": return make(`Too many codes requested. Please try again in ${waitText(retryAfterMs)}.`);
    case "OTP_LOCKED": return make(`Too many wrong attempts. Your number is locked for ${waitText(retryAfterMs)}.`);
    case "OTP_INVALID": return make("That code is incorrect or has expired. Check it, or request a new code.");
    case "AUTH_INVALID": return make("We couldn't sign you in. Please contact support if this continues.");
    case "VALIDATION_ERROR": return make("Please check the code and try again.");
  }
  if (kind === "rate_limited") return make(`Too many attempts. Please try again in ${waitText(retryAfterMs)}.`);
  if (kind === "server") return make("Sign-in is temporarily unavailable. Please try again in a few minutes.");
  return error;
}

export interface PhoneSession {
  id: string;
  firstName: string;
  lastName: string;
  role: string;
  status: string;
  accessToken: string;
}

/** A wrong shape must never become a signed-in user. Phone-only patients may have no name yet. */
export function parsePhoneSession(data: unknown): PhoneSession {
  const d = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  const u = (d.user && typeof d.user === "object" ? d.user : {}) as Record<string, unknown>;
  if (!nonEmpty(u._id) || !nonEmpty(u.role) || !nonEmpty(u.status) || !nonEmpty(d.accessToken)) {
    throw new ApiError("unknown", "We received an unexpected response from the server. Please try again.");
  }
  return {
    id: u._id,
    firstName: typeof u.firstName === "string" ? u.firstName : "",
    lastName: typeof u.lastName === "string" ? u.lastName : "",
    role: u.role,
    status: u.status,
    accessToken: d.accessToken
  };
}

/* ------------------------------------------------------------------------------------------------
 * Real email + password login (POST /auth/login; the base URL already ends in /api).
 * Never log the request or the response: they hold a password and tokens.
 * ---------------------------------------------------------------------------------------------- */

export interface LoginSession {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  status: string;
  token: string;
  refreshToken: string;
}

export type EmailLoginResult =
  | { type: "session"; session: LoginSession }
  | { type: "two_factor_required" };

export const TWO_FACTOR_CODE = "STAFF_2FA_REQUIRED";


/** Checks the response at runtime: a wrong shape must never become a signed-in user. */
function parseLoginResponse(data: unknown): LoginSession {
  const d = (data && typeof data === "object" ? data : {}) as Record<string, unknown>;
  if (
    !nonEmpty(d._id) || !nonEmpty(d.email) || !nonEmpty(d.role) || !nonEmpty(d.status) ||
    !nonEmpty(d.token) || !nonEmpty(d.refreshToken) ||
    typeof d.firstName !== "string" || typeof d.lastName !== "string"
  ) {
    throw new ApiError("unknown", "We received an unexpected response from the server. Please try again.");
  }
  return {
    id: d._id, firstName: d.firstName, lastName: d.lastName, email: d.email,
    role: d.role, status: d.status, token: d.token, refreshToken: d.refreshToken
  };
}

/** Rejects with an ApiError (readable message) on failure. Returns a session only for a complete login. */
export async function loginWithEmail(email: string, password: string): Promise<EmailLoginResult> {
  if (!env.apiBaseUrl) {
    throw new ApiError("unknown", "Sign-in isn't available because the server address isn't set up in this build.");
  }
  try {
    const data = await api.post<unknown>("/auth/login", { email, password });
    if (data && typeof data === "object" && (data as { code?: unknown }).code === TWO_FACTOR_CODE) {
      return { type: "two_factor_required" };
    }
    return { type: "session", session: parseLoginResponse(data) };
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.code === TWO_FACTOR_CODE) return { type: "two_factor_required" };
    if (apiError.kind === "unauthorized") {
      // Same text for a wrong password and an unknown email, so accounts cannot be guessed.
      throw new ApiError("unauthorized", "Invalid email or password.", apiError.status, apiError.fieldErrors, apiError.code);
    }
    throw apiError;
  }
}

/* ------------------------------------------------------------------------------------------------
 * Session verification. Backend route (verified in the web backend): GET /api/patients/profile,
 * protected by `protect` + `authorizeRoles('Patient')`; it returns the Patient document with
 * `user` populated ({ _id, firstName, lastName, email, phone, gender }).
 * Only the fields the app needs are read; email, phone and gender are deliberately ignored.
 * ---------------------------------------------------------------------------------------------- */
export interface VerifiedPatient { id: string; firstName: string; lastName: string }

export async function fetchPatientProfile(): Promise<VerifiedPatient> {
  const data = await api.get<unknown>("/patients/profile");
  const user = (data as { user?: unknown } | null)?.user;
  const u = (user && typeof user === "object" ? user : {}) as Record<string, unknown>;
  if (!nonEmpty(u._id) || typeof u.firstName !== "string" || typeof u.lastName !== "string") {
    throw new ApiError("unknown", "We received an unexpected response from the server. Please try again.");
  }
  return { id: u._id, firstName: u.firstName, lastName: u.lastName };
}

/* ------------------------------------------------------------------------------------------------
 * Staff two-factor (Doctor, Partner, Volunteer). Verified in the web backend:
 *  1. POST /auth/login with a staff account answers 403 { code: "STAFF_2FA_REQUIRED" } (handled above).
 *  2. POST /auth/phone/staff/login { email, password } -> 200 { success, challengeToken (64 hex), expiresIn: 300 }
 *     and an SMS code to the account's registered mobile. 401 AUTH_INVALID (bad password, inactive, or not
 *     Approved), 429 STAFF_RATE_LIMITED (10/email and 30/IP per hour) or OTP_COOLDOWN / OTP_RATE_LIMITED / OTP_LOCKED.
 *  3. POST /auth/phone/staff/otp { challengeToken, otp } -> 200 { success, user, accessToken } + the refresh cookie
 *     (same modern session as phone OTP). 400 OTP_INVALID (wrong, expired or unknown challenge),
 *     429 OTP_LOCKED (5 wrong codes lock the number for 15 minutes and discard the code).
 * Never log the password, the challenge token, the OTP or any token.
 * ---------------------------------------------------------------------------------------------- */

const CHALLENGE_FORMAT = /^[a-f0-9]{64}$/;

function staffAuthError(error: ApiError, stage: "login" | "otp"): ApiError {
  const { code, kind, status, retryAfterMs } = error;
  const make = (message: string) => new ApiError(kind, message, status, undefined, code, retryAfterMs);
  if (code === "STAFF_RATE_LIMITED") return make("Too many sign-in attempts. Please try again in about an hour.");
  if (code === "AUTH_INVALID") {
    return make(stage === "login"
      // The password was already accepted by the first step, so this means the account itself is not usable.
      ? "We couldn't continue sign-in. Your account may not be approved yet or may be inactive. Please contact support."
      : "We couldn't sign you in. Please start again.");
  }
  if (code === "OTP_INVALID") {
    return make(stage === "otp"
      ? "That code is incorrect or has expired. Check it, or go back and sign in again for a new code."
      : "We couldn't send the code. Please try again.");
  }
  return otpAuthError(error);
}

/** True when the failure means this challenge can no longer be used (the user must start again). */
export const isChallengeDead = (error: ApiError) =>
  error.code === "OTP_LOCKED" || error.code === "AUTH_INVALID" || error.code === "STAFF_RATE_LIMITED";

/** Starts the challenge: the server checks the password again and sends the SMS code. Returns the challenge token. */
export async function startStaffChallenge(email: string, password: string): Promise<{ challengeToken: string; expiresIn: number }> {
  return startChallenge("/auth/phone/staff/login", email, password);
}

/**
 * Patient two-factor, step 1: POST /auth/phone/patient/login { email, password } -> { challengeToken, expiresIn } and an
 * SMS code to the mobile number on the account. 401 AUTH_INVALID means "not a patient account, or wrong password";
 * 400 PHONE_UNAVAILABLE means the account has no usable mobile number; 404 means a server without this route.
 */
export async function startPatientChallenge(email: string, password: string): Promise<{ challengeToken: string; expiresIn: number }> {
  return startChallenge("/auth/phone/patient/login", email, password);
}

async function startChallenge(path: string, email: string, password: string): Promise<{ challengeToken: string; expiresIn: number }> {
  try {
    const data = (await api.post<unknown>(path, { email, password })) as Record<string, unknown> | null;
    const token = data?.challengeToken;
    const expiresIn = data?.expiresIn;
    if (typeof token !== "string" || !CHALLENGE_FORMAT.test(token)) {
      throw new ApiError("unknown", "We received an unexpected response from the server. Please try again.");
    }
    return { challengeToken: token, expiresIn: typeof expiresIn === "number" && expiresIn > 0 && expiresIn <= 600 ? expiresIn : 300 };
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError.code === "PHONE_UNAVAILABLE") {
      throw new ApiError(apiError.kind, "There is no mobile number on this account to send the code to. Please contact support.", apiError.status, undefined, apiError.code);
    }
    throw staffAuthError(apiError, "login");
  }
}

/** Resolves with the session (role/status are checked by the caller); rejects with an ApiError. */
export async function verifyStaffOtp(challengeToken: string, otp: string, kind: "staff" | "patient" = "staff"): Promise<PhoneSession> {
  try {
    const path = kind === "patient" ? "/auth/phone/patient/otp" : "/auth/phone/staff/otp";
    return parsePhoneSession(await api.post<unknown>(path, { challengeToken, otp }));
  } catch (error) {
    throw staffAuthError(toApiError(error), "otp");
  }
}
/* ------------------------------------------------------------------------------------------------
 * Forgot password (all roles). Backend (added to the web backend's auth module, mounted at /api/auth/phone):
 *   POST /auth/phone/password/forgot { email }                    -> 200, always the same answer (no account enumeration);
 *        the SMS code goes to the mobile number registered on the account.
 *   POST /auth/phone/password/reset  { email, otp, newPassword }  -> 200; 400 OTP_INVALID (wrong, expired or unknown),
 *        429 OTP_LOCKED (5 wrong codes, 15 min) / RESET_RATE_LIMITED; every cookie session of the account is revoked.
 * Never log the email, the code or the password.
 * ---------------------------------------------------------------------------------------------- */

function resetError(error: ApiError): ApiError {
  const { code, kind, status, retryAfterMs } = error;
  if (code === "RESET_RATE_LIMITED") {
    return new ApiError(kind, "Too many password reset requests. Please try again in about an hour.", status, undefined, code, retryAfterMs);
  }
  if (code === "OTP_INVALID") {
    return new ApiError(kind, "That code is incorrect or has expired. Check it, or request a new code.", status, undefined, code, retryAfterMs);
  }
  if (code === "VALIDATION_ERROR") {
    return new ApiError(kind, "Please check your email, the code and your new password, then try again.", status, undefined, code, retryAfterMs);
  }
  return otpAuthError(error);
}

export async function requestPasswordReset(email: string): Promise<void> {
  if (!env.apiBaseUrl) throw new ApiError("unknown", "This isn't available because the server address isn't set up in this build.");
  try {
    await api.post<unknown>("/auth/phone/password/forgot", { email });
  } catch (error) {
    throw resetError(toApiError(error));
  }
}

export async function resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
  if (!env.apiBaseUrl) throw new ApiError("unknown", "This isn't available because the server address isn't set up in this build.");
  try {
    await api.post<unknown>("/auth/phone/password/reset", { email, otp, newPassword });
  } catch (error) {
    throw resetError(toApiError(error));
  }
}
