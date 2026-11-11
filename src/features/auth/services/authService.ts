import { DEMO_OTP } from "@/constants/appConstants";
import { env } from "@/config/env";
import { SECURITY } from "@/config/security";
import { AttemptLimiter, WindowLimiter } from "@/security/rateLimiter";
import type { AuthResult } from "@/features/auth/types/authTypes";

/**
 * Demo-only authentication. Replace this with real OTP endpoints and server-side
 * verification before releasing the app: a code embedded in a mobile app is not secure, and
 * the real limits (attempts, expiry, resend) must be enforced by the server.
 *
 * Until then the guards below keep the demo behaving like the real thing and make sure it
 * can never be used in a production build.
 */
const UNAVAILABLE: AuthResult = { success: false, message: "Sign-in isn't available in this build. Please update the app." };
const LOCKED: AuthResult = { success: false, message: "Too many wrong attempts. Please wait a minute and try again." };

const verifyLimiter = new AttemptLimiter(SECURITY.otp.maxVerifyAttempts, SECURITY.otp.lockoutMs);
const sendLimiter = new WindowLimiter(SECURITY.otp.maxSendsPerWindow, SECURITY.otp.sendWindowMs);

let issuedAt = 0;
let codePending = false;

export async function requestOtpDemo(): Promise<AuthResult> {
  if (!env.demoAuthEnabled) return UNAVAILABLE;
  if (verifyLimiter.lockedFor() > 0) return LOCKED;
  if (!sendLimiter.tryConsume()) {
    return { success: false, message: "Too many codes requested. Please try again in a few minutes." };
  }
  issuedAt = Date.now();
  codePending = true;
  return { success: true, message: "Code sent." };
}

export async function verifyOtpDemo(otp: string): Promise<AuthResult> {
  if (!env.demoAuthEnabled) return UNAVAILABLE;
  if (verifyLimiter.lockedFor() > 0) return LOCKED;

  if (!codePending || Date.now() - issuedAt > SECURITY.otp.ttlMs) {
    codePending = false;
    return { success: false, message: "That code has expired. Please request a new one." };
  }

  if (otp !== DEMO_OTP) {
    const { locked } = verifyLimiter.recordFailure();
    return locked ? LOCKED : { success: false, message: "That code doesn't match. Please check and try again." };
  }

  // A code works once.
  codePending = false;
  verifyLimiter.reset();
  return { success: true, message: "Demo verification successful." };
}
