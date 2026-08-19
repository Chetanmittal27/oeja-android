// Shared validation helpers used across auth & registration forms

export const isRequired = (value: string) => value.trim().length > 0;

// Strict, practical email validation:
// - local part: letters/digits/._%+- , cannot start/end with a dot, no consecutive dots
// - domain: one or more labels of letters/digits/hyphen (not starting/ending with hyphen)
// - TLD: at least 2 letters (e.g. .com, .in, .co.in)
const EMAIL_REGEX =
  /^(?!.*\.\.)[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

export const isValidEmail = (email: string) => EMAIL_REGEX.test(email.trim());

// Indian mobile numbers: 10 digits, starting 6-9
export const isValidPhone = (phone: string) => /^[6-9]\d{9}$/.test(phone.trim());

const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/;

export interface PasswordChecks {
  minLength: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  special: boolean;
}

export const PASSWORD_MIN_LENGTH = 8;

export const getPasswordChecks = (password: string): PasswordChecks => ({
  minLength: password.length >= PASSWORD_MIN_LENGTH,
  uppercase: /[A-Z]/.test(password),
  lowercase: /[a-z]/.test(password),
  number: /[0-9]/.test(password),
  special: SPECIAL_CHAR_REGEX.test(password),
});

export const isValidPassword = (password: string) => {
  const checks = getPasswordChecks(password);
  return checks.minLength && checks.uppercase && checks.lowercase && checks.number && checks.special;
};

export const isNumeric = (value: string) => /^\d+$/.test(value.trim());

export const isValidYear = (year: string) => /^(19|20)\d{2}$/.test(year.trim());

// dd-mm-yyyy
export const isValidDob = (dob: string) => {
  if (!/^\d{2}-\d{2}-\d{4}$/.test(dob.trim())) return false;
  const [d, m, y] = dob.split('-').map(Number);
  if (m < 1 || m > 12) return false;
  const daysInMonth = new Date(y, m, 0).getDate();
  if (d < 1 || d > daysInMonth) return false;
  const dobDate = new Date(y, m - 1, d);
  const today = new Date();
  if (dobDate > today) return false;
  const age = today.getFullYear() - y;
  if (age > 120) return false;
  return true;
};

export type Errors = Record<string, string>;

export const hasErrors = (errors: Errors) => Object.values(errors).some((v) => !!v);
export const isValidOrgPhone = (phone: string) => /^[+]?[\d\s\-()]{7,20}$/.test(phone.trim());