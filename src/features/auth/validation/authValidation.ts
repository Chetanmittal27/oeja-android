import { isValidOtp } from "@/utils/validationUtils";

export function validateOtp(otp: string): string | null {
  return isValidOtp(otp) ? null : "Enter the 6-digit code.";
}
