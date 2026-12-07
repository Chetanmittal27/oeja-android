import axios, { type AxiosRequestConfig, type InternalAxiosRequestConfig } from "axios";
import { env } from "@/config/env";
import { secureStorage } from "@/security/secureStorage";
import { ApiError, toApiError } from "./apiError";

const ACCESS_KEY = "oeja.accessToken";
const REFRESH_KEY = "oeja.refreshToken";
const KIND_KEY = "oeja.sessionKind"; // "legacy" | "modern": a marker only, never a credential
const PENDING_LOGOUT_KEY = "oeja.pendingLogout"; // a modern sign-out whose server call has not succeeded yet
const REFRESH_PATH = "/auth/refresh"; // legacy email sessions: POST { refreshToken } -> { token }
const PHONE_REFRESH_PATH = "/auth/phone/refresh"; // modern phone sessions: HTTP-only cookie -> { user, accessToken }
const PHONE_LOGOUT_PATH = "/auth/phone/logout";
const REQUEST_TIMEOUT_MS = 20_000;
const LOGOUT_TIMEOUT_MS = 10_000;
/** The modern endpoints reject requests without this header (CSRF guard). */
const MODERN_HEADERS = { "X-Requested-With": "XMLHttpRequest", Accept: "application/json" } as const;

/**
 * legacy - email/password session: access + refresh token kept in SecureStore, sent as a Bearer token.
 * modern - phone OTP session: the access token lives in MEMORY ONLY; the refresh token is an HTTP-only
 *          cookie held by the native networking layer. This app never reads, copies or logs that cookie.
 * The two kinds never share credentials: a request only ever carries the token of the active kind.
 */
export type SessionKind = "legacy" | "modern";

/* ---------- token helpers (the only place tokens are read or written) ---------- */

/**
 * Every token write/delete runs one after another. Without this, a sign-out that is still deleting
 * tokens could finish AFTER a quick sign-in has saved new ones and wipe the new session.
 */
let tokenQueue: Promise<unknown> = Promise.resolve();
function serial<T>(task: () => Promise<T>): Promise<T> {
  const run = tokenQueue.catch(() => undefined).then(task);
  tokenQueue = run;
  return run;
}

export const tokenStore = {
  getAccess: () => secureStorage.get(ACCESS_KEY),

  getRefresh: () => secureStorage.get(REFRESH_KEY),

  /** Which kind of session is stored. Missing marker + legacy tokens = a legacy session saved by an older build. */
  getKind: async (): Promise<SessionKind | null> => {
    const value = await secureStorage.get(KIND_KEY);
    return value === "legacy" || value === "modern" ? value : null;
  },

  hasPendingLogout: async () => (await secureStorage.get(PENDING_LOGOUT_KEY)) !== null,

  save: (access: string, refresh?: string) =>
    serial(async () => {
      await secureStorage.remove(REFRESH_KEY);
      if (refresh) await secureStorage.set(REFRESH_KEY, refresh);
      await secureStorage.set(ACCESS_KEY, access);
      await secureStorage.set(KIND_KEY, "legacy");
    }),

  saveAccess: (access: string) => serial(() => secureStorage.set(ACCESS_KEY, access)),

  /** Modern session: remember only the marker, and make sure no legacy token is left behind. */
  markModern: () =>
    serial(async () => {
      await Promise.all([secureStorage.remove(ACCESS_KEY), secureStorage.remove(REFRESH_KEY)]);
      await secureStorage.set(KIND_KEY, "modern");
      await secureStorage.remove(PENDING_LOGOUT_KEY); // the new cookie replaces the old one
    }),

  clear: () =>
    serial(async () => {
      await Promise.all([secureStorage.remove(ACCESS_KEY), secureStorage.remove(REFRESH_KEY), secureStorage.remove(KIND_KEY)]);
    })
};

/**
 * The auth store registers this at startup (e.g. `() => useAuthStore.getState().signOut()`).
 * Done this way so apiClient never imports the store, which would create a circular import.
 */
let onSessionExpired: () => void = () => undefined;
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

/* ---------- axios instance ---------- */

/** Public requests and guest bearer tokens must not read, refresh, or clear the app session. */
export type IsolatedRequestConfig = AxiosRequestConfig & { skipAppSession: true };
const isIsolatedRequest = (config: InternalAxiosRequestConfig) =>
  (config as InternalAxiosRequestConfig & { skipAppSession?: true }).skipAppSession === true;

export const http = axios.create({
  baseURL: env.apiBaseUrl, // https only (http://localhost / 10.0.2.2 in dev), enforced in env.ts
  timeout: REQUEST_TIMEOUT_MS,
  headers: { Accept: "application/json" }
});

http.interceptors.request.use(async (config) => {
  if (!env.apiBaseUrl) {
    throw new ApiError(
    "unknown",
    "Backend API URL is not configured."
    );
  }

  // Sign-in requests never carry a previous session's token.
  const url = typeof config.url === "string" ? config.url : "";
  const isSignIn = url.startsWith("/auth/login") || url.startsWith("/auth/register") || url.startsWith("/auth/phone/");
  let token: string | null = null;
  if (!isSignIn && !isIsolatedRequest(config)) {
    if (currentKind === "modern") token = modernAccessToken;
    else if (currentKind === "legacy") {
      const stored = await tokenStore.getAccess();
      if (currentKind === "legacy") token = stored; // the session may have changed while reading
    }
  }
  if (token) config.headers.set("Authorization", `Bearer ${token}`);
  return config;
});

/* ---------- 401 -> refresh once -> retry; otherwise sign out ---------- */

type RetriableConfig = InternalAxiosRequestConfig & { _retried?: boolean };

/**
 * ok          - a new access token was obtained (legacy: also stored; modern: kept in memory).
 * invalid     - the server confirmed the session is gone (legacy 400/401/403 or none stored; modern 401).
 * unavailable - anything temporary (offline, timeout, 429, 5xx, storage trouble): keep the session.
 * `user` is the server's description of the account (modern refresh only); callers must validate it.
 */
export type RefreshOutcome =
  | { kind: "ok"; token: string; user?: unknown }
  | { kind: "invalid" }
  | { kind: "unavailable" };

let refreshing: Promise<RefreshOutcome> | null = null; // single flight: parallel 401s share one refresh
let currentKind: SessionKind | null = null;
let modernAccessToken: string | null = null;

/**
 * Bumped on sign-out, on every new sign-in and when a demo session starts. A refresh that was started
 * under an older generation can no longer store a token, retry a request or sign anyone out, so a late
 * response can never bring back a session the user has already left.
 */
let authGeneration = 0;
export function invalidateAuthSession() {
  authGeneration += 1;
  refreshing = null;
  currentKind = null;
  modernAccessToken = null;
}

export const getSessionKind = () => currentKind;
/** Used to authenticate the app's socket to the same backend as its API requests. */
export const getModernAccessToken = () => modernAccessToken;
export async function getAccountSocketToken() {
  const generation = authGeneration;
  const token = currentKind === "legacy" ? await tokenStore.getAccess() : modernAccessToken;
  return generation === authGeneration ? token : null;
}
export function activateLegacySession() { currentKind = "legacy"; modernAccessToken = null; }
export function activateModernSession(accessToken: string) { currentKind = "modern"; modernAccessToken = accessToken; }

async function refreshLegacy(generation: number): Promise<RefreshOutcome> {
  let refresh: string | null;
  try {
    refresh = await secureStorage.get(REFRESH_KEY);
  } catch {
    return { kind: "unavailable" };
  }
  if (generation !== authGeneration) return { kind: "unavailable" };
  if (!refresh) return { kind: "invalid" };

  try {
    // Plain axios (not `http`) so this call skips our interceptors and cannot loop.
    const res = await axios.post(
      `${env.apiBaseUrl}${REFRESH_PATH}`,
      { refreshToken: refresh },
      { timeout: REQUEST_TIMEOUT_MS }
    );
    const { token } = res.data ?? {};
    if (typeof token !== "string" || !token) return { kind: "unavailable" }; // odd 200: not proof of a bad session

    if (generation !== authGeneration) return { kind: "unavailable" }; // user signed out (or in again) meanwhile

    await tokenStore.saveAccess(token);
    if (generation !== authGeneration) {
      await tokenStore.clear().catch(() => undefined);
      return { kind: "unavailable" };
    }
    return { kind: "ok", token };
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    return status === 400 || status === 401 || status === 403 ? { kind: "invalid" } : { kind: "unavailable" };
  }
}

/**
 * Modern refresh: the HTTP-only cookie is attached by the native networking layer, so there is nothing to
 * read or send here. The server ROTATES the cookie and treats a repeat of an old one as theft (it revokes
 * every session of the user), so this must only ever run once at a time: see `startRefresh`.
 * Only a 401 is proof the session is gone. 403 (missing CSRF header = a bug), 400, 429 and 5xx are not.
 */
async function refreshModern(generation: number): Promise<RefreshOutcome> {
  try {
    const res = await axios.post(`${env.apiBaseUrl}${PHONE_REFRESH_PATH}`, {}, { timeout: REQUEST_TIMEOUT_MS, headers: MODERN_HEADERS });
    const token = (res.data as { accessToken?: unknown } | null)?.accessToken;
    if (typeof token !== "string" || !token) return { kind: "unavailable" };
    if (generation !== authGeneration) return { kind: "unavailable" }; // session ended meanwhile (the cookie was rotated; sign-out waits for this call)
    if (currentKind === "modern") modernAccessToken = token;
    return { kind: "ok", token, user: (res.data as { user?: unknown }).user };
  } catch (error) {
    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    return status === 401 ? { kind: "invalid" } : { kind: "unavailable" };
  }
}

function startRefresh(kind: SessionKind, generation: number): Promise<RefreshOutcome> {
  if (!refreshing) {
    const attempt: Promise<RefreshOutcome> = (kind === "modern" ? refreshModern(generation) : refreshLegacy(generation)).finally(() => {
      if (refreshing === attempt) refreshing = null;
    });
    refreshing = attempt;
  }
  return refreshing;
}

/** App start for a stored modern session: joins any refresh already running instead of starting a second one. */
export const refreshModernSession = () => startRefresh("modern", authGeneration);

http.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error?.config as RetriableConfig | undefined;
    const isAuthCall = typeof original?.url === "string" && original.url.startsWith("/auth/");
    const kind = currentKind;

    if (error?.response?.status === 401 && original && !original._retried && !isAuthCall && !isIsolatedRequest(original) && kind) {
      original._retried = true;
      const generation = authGeneration;
      const outcome = await startRefresh(kind, generation);
      if (generation === authGeneration) {
        if (outcome.kind === "ok") {
          original.headers.set("Authorization", `Bearer ${outcome.token}`);
          return http(original);
        }
        if (outcome.kind === "invalid") {
          await tokenStore.clear().catch(() => undefined);
          onSessionExpired();
        } else {
          // Temporary trouble: keep the session and tell the caller it was a connection problem.
          return Promise.reject(new ApiError("network", "We couldn't verify your session. Please check your connection and try again."));
        }
      }
    }
    return Promise.reject(toApiError(error)); // screens only ever see ApiError
  }
);

/* ---------- ending a session (and revoking a modern one on the server) ---------- */

let cleanup: Promise<void> = Promise.resolve();
/** Resolves when any sign-out / server logout started earlier has finished. A new sign-in waits for it. */
export const awaitSessionCleanup = () => cleanup;
const track = (task: Promise<unknown>) => { cleanup = Promise.all([cleanup, task.catch(() => undefined)]).then(() => undefined); };

/**
 * POST /auth/phone/logout revokes the session on the server and clears the cookie. It waits for a refresh that
 * is still running first (otherwise the rotated cookie could outlive the logout). If the server cannot be
 * reached, the "pending logout" marker stays so it is retried later.
 */
async function sendModernLogout(inflightRefresh: Promise<unknown> | null): Promise<void> {
  await inflightRefresh?.catch(() => undefined);
  try {
    await axios.post(`${env.apiBaseUrl}${PHONE_LOGOUT_PATH}`, {}, { timeout: LOGOUT_TIMEOUT_MS, headers: MODERN_HEADERS });
    await serial(() => secureStorage.remove(PENDING_LOGOUT_KEY));
  } catch {
    // Offline or server trouble: keep the marker; flushPendingLogout() retries on the next start.
  }
}

/**
 * Sign-out / session end for BOTH kinds. Cancels pending refreshes, deletes stored credentials and, for a
 * modern session, revokes it on the server. Returns when local cleanup is done; the server call is tracked
 * through awaitSessionCleanup().
 */
export function endStoredSession(): Promise<void> {
  const inflight = refreshing;
  const wasModern = currentKind === "modern";
  invalidateAuthSession();
  const local = serial(async () => {
    let marker: string | null = null;
    try { marker = await secureStorage.get(KIND_KEY); } catch { /* treat as unknown */ }
    const modern = wasModern || marker === "modern";
    if (modern) await secureStorage.set(PENDING_LOGOUT_KEY, "1").catch(() => undefined);
    await Promise.all([secureStorage.remove(ACCESS_KEY), secureStorage.remove(REFRESH_KEY), secureStorage.remove(KIND_KEY)]);
    return modern;
  });
  track(local.then((modern) => (modern && env.apiBaseUrl ? sendModernLogout(inflight) : undefined)));
  return local.then(() => undefined);
}

/** Retries a sign-out whose server call failed earlier. Safe to call at every app start. */
export function flushPendingLogout(): void {
  if (!env.apiBaseUrl) return;
  track((async () => {
    if (await tokenStore.hasPendingLogout()) await sendModernLogout(null);
  })());
}

/** Revokes a just-created modern session that this app refused to use (wrong role, storage failure...). */
export function revokeModernSession(): void {
  if (!env.apiBaseUrl) return;
  track(sendModernLogout(null));
}

/* ---------- typed request helpers ---------- */

export const api = {
  get: <T>(url: string, config?: AxiosRequestConfig) => http.get<T>(url, config).then((r) => r.data),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) => http.post<T>(url, body, config).then((r) => r.data),
  put: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) => http.put<T>(url, body, config).then((r) => r.data),
  patch: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) => http.patch<T>(url, body, config).then((r) => r.data),
  delete: <T>(url: string, config?: AxiosRequestConfig) => http.delete<T>(url, config).then((r) => r.data),

  /** multipart upload for registration documents / scan files. Pass `{ uri, name, type }` objects. */
  upload: <T>(
  url: string,
  form: FormData,
  config?: AxiosRequestConfig
) =>
  http.post<T>(url, form, {
    ...config,
    timeout: config?.timeout ?? 120_000
  }).then((r) => r.data)
};
