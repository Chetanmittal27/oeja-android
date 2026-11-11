// Control characters (except tab / line feed / carriage return) and invisible or
// direction-override characters that can hide or reorder text.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
const INVISIBLE_CHARS = /[\u200B-\u200F\u202A-\u202E\u2060-\u2064\u2066-\u2069\uFEFF]/g;

export function stripUnsafeChars(value: string): string {
  return value.replace(CONTROL_CHARS, "").replace(INVISIBLE_CHARS, "");
}

function clamp(value: string, maxLength: number): string {
  const chars = Array.from(value); // counts emoji / Devanagari clusters as the user sees them
  return chars.length > maxLength ? chars.slice(0, maxLength).join("") : value;
}

interface Options {
  /** Keep line breaks (notes, messages). Default: false (single line). */
  multiline?: boolean;
}

/**
 * Use while the user is typing: removes unsafe characters and enforces the length,
 * but keeps spaces so typing still feels normal.
 */
export function sanitizeInput(value: string, maxLength: number, options: Options = {}): string {
  let out = stripUnsafeChars(String(value ?? ""));
  out = options.multiline ? out.replace(/\r\n?/g, "\n") : out.replace(/[\r\n\t]+/g, " ");
  return clamp(out, maxLength);
}

/** Use when submitting: same as sanitizeInput, then trims and collapses repeated spaces. */
export function sanitizeText(value: string, maxLength: number, options: Options = {}): string {
  const cleaned = sanitizeInput(value, maxLength, options).replace(/[ \t]+/g, " ");
  return (options.multiline ? cleaned.replace(/\n{3,}/g, "\n\n") : cleaned).trim();
}

export function digitsOnly(value: string, maxLength = Number.POSITIVE_INFINITY): string {
  return String(value ?? "").replace(/\D/g, "").slice(0, maxLength);
}
