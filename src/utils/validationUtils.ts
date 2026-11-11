import { SECURITY } from "@/config/security";

/** Valid Indian mobile: 10 digits starting 6-9, and not an obvious fake such as 9999999999. */
export function isValidIndianMobile(value: string): boolean {
  const v = value.trim();
  if (!/^[6-9]\d{9}$/.test(v)) return false;
  return !/^(\d)\1{9}$/.test(v);
}

/** Turns typed or pasted input ("+91 98110 00047", "09811000047") into at most 10 digits. */
export function normalizeMobileInput(raw: string): string {
  let digits = String(raw ?? "").replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length > 10 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function isValidOtp(value: string): boolean {
  return new RegExp(`^\\d{${SECURITY.otp.length}}$`).test(value.trim());
}

/** Letters (Latin or Devanagari), spaces, dots, apostrophes and hyphens only. */
export function isValidPersonName(value: string): boolean {
  const v = value.trim();
  if (v.length < 2 || v.length > SECURITY.input.nameMax) return false;
  return /^[A-Za-z\u00C0-\u024F\u0900-\u097F][A-Za-z\u00C0-\u024F\u0900-\u097F .'-]*$/.test(v);
}

export function isValidAge(age: number): boolean {
  return Number.isInteger(age) && age >= 0 && age <= 120;
}
