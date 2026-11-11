/**
 * Everything that holds user data in memory registers a reset here. Signing out (or an
 * automatic timeout) calls resetSessionData(), so the next person to use the phone never sees
 * the previous user's bookings, scan details, family list or cached responses.
 */
const resetters = new Set<() => void>();

export function onSessionReset(reset: () => void): void {
  resetters.add(reset);
}

export function resetSessionData(): void {
  resetters.forEach((reset) => reset());
}
