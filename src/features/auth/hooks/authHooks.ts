import { useRef, useState } from "react";
import { validateOtp, validatePhone } from "@/features/auth/validation/authValidation";
import { requestOtpDemo, verifyOtpDemo } from "@/features/auth/services/authService";
import type { AuthResult } from "@/features/auth/types/authTypes";
import { digitsOnly } from "@/security/sanitize";
import { logger } from "@/security/logger";

const FAILED: AuthResult = { success: false, message: "Something went wrong. Please try again." };
const IGNORED: AuthResult = { success: false, message: "" }; // double tap while a request is running

export function useDemoLogin() {
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  async function run(task: () => Promise<AuthResult>): Promise<AuthResult> {
    if (inFlight.current) return IGNORED;
    inFlight.current = true;
    setBusy(true);
    try {
      return await task();
    } catch (error) {
      logger.error("Login request failed", error); // redacted; never shown to the user
      return FAILED;
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function requestCode(phone: string): Promise<AuthResult> {
    const clean = digitsOnly(phone, 10);
    const error = validatePhone(clean);
    if (error) return { success: false, message: error };
    return run(() => requestOtpDemo());
  }

  async function verifyCode(otp: string): Promise<AuthResult> {
    const clean = digitsOnly(otp, 6);
    const error = validateOtp(clean);
    if (error) return { success: false, message: error };
    return run(() => verifyOtpDemo(clean));
  }

  return { busy, requestCode, verifyCode };
}
