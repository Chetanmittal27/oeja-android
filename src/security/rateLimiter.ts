type Clock = () => number;

/** Locks for a while after too many failures (e.g. wrong OTP codes). */
export class AttemptLimiter {
  private failures = 0;
  private lockedUntil = 0;

  constructor(
    private readonly maxAttempts: number,
    private readonly lockoutMs: number,
    private readonly now: Clock = Date.now
  ) {}

  /** Milliseconds left on the lock, or 0 when not locked. */
  lockedFor(): number {
    const left = this.lockedUntil - this.now();
    if (left > 0) return left;
    if (this.lockedUntil !== 0) this.reset(); // lock expired: start fresh
    return 0;
  }

  recordFailure(): { locked: boolean; attemptsLeft: number } {
    this.failures += 1;
    if (this.failures >= this.maxAttempts) {
      this.lockedUntil = this.now() + this.lockoutMs;
      return { locked: true, attemptsLeft: 0 };
    }
    return { locked: false, attemptsLeft: this.maxAttempts - this.failures };
  }

  reset() {
    this.failures = 0;
    this.lockedUntil = 0;
  }
}

/** Allows at most `max` events per rolling window (e.g. OTP requests). */
export class WindowLimiter {
  private events: number[] = [];

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: Clock = Date.now
  ) {}

  private prune() {
    const cutoff = this.now() - this.windowMs;
    this.events = this.events.filter((time) => time > cutoff);
  }

  tryConsume(): boolean {
    this.prune();
    if (this.events.length >= this.max) return false;
    this.events.push(this.now());
    return true;
  }

  reset() {
    this.events = [];
  }
}
