/**
 * Logging that cannot leak personal or medical data.
 *  - Release builds print nothing (hook a crash reporter in later).
 *  - Development builds print, but values under sensitive keys and phone-like numbers are redacted.
 * Never call console.* directly for anything that might contain user data.
 */
const SENSITIVE_KEY =
  /(phone|mobile|otp|token|password|secret|authorization|name|email|address|abha|aadhaar|oejaid|notes|reason|symptom|record|report|message)/i;

function redactString(value: string): string {
  return value.replace(/\b[6-9]\d{9}\b/g, "[phone]").replace(/\b\d{6}\b/g, "[code]");
}

function redact(value: unknown, depth = 0): unknown {
  if (value instanceof Error) return `${value.name}: ${redactString(value.message)}`;
  if (typeof value === "string") return redactString(value);
  if (value === null || typeof value !== "object") return value;
  if (depth > 3) return "[truncated]";
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => redact(item, depth + 1));

  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    out[key] = SENSITIVE_KEY.test(key) ? "[redacted]" : redact(item, depth + 1);
  }
  return out;
}

function print(level: "log" | "warn" | "error", message: string, data?: unknown) {
  if (!__DEV__) return; // TODO: forward redacted errors to a crash reporter in release builds
  const args = data === undefined ? [message] : [message, redact(data)];
  // eslint-disable-next-line no-console
  console[level](...args);
}

export const logger = {
  debug: (message: string, data?: unknown) => print("log", message, data),
  warn: (message: string, data?: unknown) => print("warn", message, data),
  error: (message: string, data?: unknown) => print("error", message, data)
};
