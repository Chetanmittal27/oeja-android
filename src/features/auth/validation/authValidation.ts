import { isValidIndianMobile, isValidOtp } from "@/utils/validationUtils";

export function validatePhone(phone: string): string | null {
  return isValidIndianMobile(phone) ? null : "Enter a valid 10-digit Indian mobile number.";
}
export function validateOtp(otp: string): string | null {
  return isValidOtp(otp) ? null : "Enter the 6-digit code.";
}
