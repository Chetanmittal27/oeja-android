export const isRequired = (value: string) => value.trim().length > 0;

// Strict, practical email validation:
// - local part: letters/digits/._%+- , cannot start/end with a dot, no consecutive dots
// - domain: one or more labels of letters/digits/hyphen (not starting/ending with hyphen)
// - TLD: at least 2 letters (e.g. .com, .in, .co.in)
const EMAIL_REGEX =
  /^(?!.*\.\.)[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

export const isValidEmail = (email: string) => EMAIL_REGEX.test(email.trim());

// Indian mobile numbers: 10 digits, starting 6-9
export const isValidPhone = (phone: string) =>
  /^[6-9]\d{9}$/.test(phone.trim());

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
  return (
    checks.minLength &&
    checks.uppercase &&
    checks.lowercase &&
    checks.number &&
    checks.special
  );
};

export const isNumeric = (value: string) => /^\d+$/.test(value.trim());

// The backend accepts qualification years from 1980 up to the current year.
export const isValidYear = (year: string) =>
  /^\d{4}$/.test(year.trim()) && Number(year) >= 1980 && Number(year) <= new Date().getFullYear();

// dd-mm-yyyy
export const isValidDob = (dob: string) => {
  if (!/^\d{2}-\d{2}-\d{4}$/.test(dob.trim())) return false;
  const [d, m, y] = dob.split("-").map(Number);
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

export const hasErrors = (errors: Errors) =>
  Object.values(errors).some((v) => !!v);
export const isValidOrgPhone = (phone: string) =>
  /^[+]?[\d\s\-()]{7,20}$/.test(phone.trim());

// ---- Partner account rules (kept in step with the backend's partner.validation.js) ----

/** "+91 98110-00047", "098110 00047" and "9811000047" all reduce to the ten digits the backend stores. */
export const normalizeIndianMobile = (value: string): string => {
  let digits = value.replace(/[\s\-().]/g, "");
  if (/^\+91\d{10}$/.test(digits)) digits = digits.slice(3);
  else if (/^91\d{10}$/.test(digits)) digits = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) digits = digits.slice(1);
  return digits;
};

export const isValidOrgMobile = (value: string) => /^[6-9]\d{9}$/.test(normalizeIndianMobile(value));

/** Organization / contact names: 2-150 characters containing at least one letter or digit. */
export const isValidOrgName = (value: string) => {
  const v = value.trim();
  return v.length >= 2 && v.length <= 150 && /[A-Za-z0-9]/.test(v);
};

/** Registration / licence numbers: 3-60 characters of letters, digits, spaces and - / . # */
export const isValidLicenseNumber = (value: string) => /^[A-Za-z0-9][A-Za-z0-9 \-/.#]{2,59}$/.test(value.trim());

export const isValidAddress = (value: string) => value.trim().length >= 3 && value.trim().length <= 300;

/** A person's name: 2-100 characters, letters plus spaces . ' - only. */
export const isValidPersonName = (value: string) => /^[\p{L}][\p{L} .'-]{1,99}$/u.test(value.trim());

/** Longest password bcrypt can use; the backend rejects anything longer. */
export const PASSWORD_MAX_LENGTH = 72;

/** bcrypt's 72 limit is in UTF-8 bytes, so a password with emoji or non-Latin letters can pass the length check and still be too long. */
export const fitsPasswordBytes = (password: string) =>
  encodeURIComponent(password).replace(/%[0-9A-F]{2}/gi, "x").length <= PASSWORD_MAX_LENGTH;

/** Most vehicles one ambulance registration can list. */
export const MAX_VEHICLES = 20;

// ---- Partner type-specific rules ----

/** "08:00 AM" style time (12-hour, AM/PM) as the operating-hours rows use. Returns minutes since midnight, or null. */
export const parseClockTime = (value: string): number | null => {
  const m = /^(0?[1-9]|1[0-2]):([0-5]\d)\s?(AM|PM)$/i.exec(value.trim());
  if (!m) return null;
  return (Number(m[1]) % 12 + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + Number(m[2]);
};

/** Indian vehicle registration (KA01AB1234, KA-01-AB-1234) or a fleet code such as AMB-2024-001: 4-20 letters, digits, - or space. */
export const isValidVehicleNumber = (value: string) => /^[A-Za-z0-9][A-Za-z0-9 -]{2,18}[A-Za-z0-9]$/.test(value.trim());

/** Driving licence: 6-20 letters, digits, - or space. */
export const isValidDrivingLicense = (value: string) => /^[A-Za-z0-9][A-Za-z0-9 -]{4,18}[A-Za-z0-9]$/.test(value.trim());
