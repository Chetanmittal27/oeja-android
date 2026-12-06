/**
 * The staff two-factor challenge token, held in MEMORY ONLY (never in state, storage or logs) and only
 * until it is used, cancelled or expires (the server allows 5 minutes). The password is never kept at all:
 * it exists only during the sign-in call, so asking for a new code means typing it again.
 */
export type ChallengeKind = "staff" | "patient";
let token: string | null = null;
let challengeKind: ChallengeKind = "staff";
let expiresAt = 0;
let timer: ReturnType<typeof setTimeout> | undefined;

export const staffChallenge = {
  set(challengeToken: string, expiresInSeconds: number, kind: ChallengeKind = "staff") {
    staffChallenge.clear();
    token = challengeToken;
    challengeKind = kind;
    expiresAt = Date.now() + expiresInSeconds * 1000;
    timer = setTimeout(staffChallenge.clear, expiresInSeconds * 1000); // wipe it from memory when it expires
  },
  /** The token, or null when there is none or it has expired. */
  get(): string | null {
    return token && Date.now() < expiresAt ? token : null;
  },
  /** Whose challenge this is: it decides which verify route the code goes to. */
  kind(): ChallengeKind {
    return challengeKind;
  },
  /** Milliseconds left (0 when none). */
  remainingMs(): number {
    return token ? Math.max(0, expiresAt - Date.now()) : 0;
  },
  clear() {
    token = null;
    challengeKind = "staff";
    expiresAt = 0;
    if (timer) clearTimeout(timer);
    timer = undefined;
  }
};
