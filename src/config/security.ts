/**
 * Central security limits. These are client-side guards for a better experience and a
 * smaller attack surface; the backend must enforce the same rules (they cannot be trusted
 * on their own because anyone can modify a mobile app).
 */
export const SECURITY = {
  otp: {
    length: 6,
    ttlMs: 5 * 60_000,
    maxVerifyAttempts: 5,
    lockoutMs: 60_000,
    maxSendsPerWindow: 3,
    sendWindowMs: 10 * 60_000
  },
  session: {
    /** Signed out automatically if the app stays in the background longer than this. */
    backgroundTimeoutMs: 5 * 60_000
  },
  input: {
    notesMax: 300,
    reasonMax: 200,
    chatMax: 500,
    searchMax: 80,
    nameMax: 60,
    maxFamilyMembers: 10
  }
} as const;
