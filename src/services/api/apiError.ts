import axios, { type AxiosError } from "axios";

export type ApiErrorKind =
  | "network"      // no connection / DNS / server unreachable
  | "timeout"
  | "unauthorized" // 401
  | "forbidden"    // 403
  | "not_found"    // 404
  | "validation"   // 400 / 422
  | "conflict"     // 409
  | "rate_limited" // 429
  | "server"       // 5xx
  | "cancelled"
  | "unknown";

export interface FieldErrors { [field: string]: string }

/** The only error type the UI ever sees. `message` is always safe to show to the user. */
export class ApiError extends Error {
  constructor(
    public readonly kind: ApiErrorKind,
    message: string,
    public readonly status?: number,
    public readonly fieldErrors?: FieldErrors,
    public readonly code?: string,
    /** Milliseconds until a rate limit / lockout ends, when the server says so. */
    public readonly retryAfterMs?: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** Assumed backend error body. Adjust once the Express error format is confirmed. */
interface BackendErrorBody {
  message?: unknown;
  code?: unknown;
  errors?: { field?: unknown; message?: unknown }[];
  retryAfter?: unknown; // phone-auth endpoints: milliseconds
}

const FALLBACK: Record<ApiErrorKind, string> = {
  network: "Unable to connect to the server. Please check your connection and try again.",
  timeout: "The request took too long. Please try again.",
  unauthorized: "Authentication failed. Please sign in again.",
  forbidden: "You don't have permission to do this.",
  not_found: "We couldn't find what you were looking for.",
  validation: "Please check the details you entered and try again.",
  conflict: "This already exists or was changed by someone else.",
  rate_limited: "Too many attempts. Please wait a moment and try again.",
  server: "Something went wrong on our side. Please try again shortly.",
  cancelled: "The request was cancelled.",
  unknown: "Something went wrong. Please try again."
};

function kindFromStatus(status: number): ApiErrorKind {
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "not_found";
  if (status === 409) return "conflict";
  if (status === 400 || status === 422) return "validation";
  if (status === 429) return "rate_limited";
  if (status >= 500) return "server";
  return "unknown";
}

const asText = (value: unknown, max = 200): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;

/** Body `retryAfter` is milliseconds; the `Retry-After` header is seconds. Capped at 24 hours. */
function retryAfterMs(bodyValue: unknown, headerValue: unknown): number | undefined {
  const fromBody = typeof bodyValue === "number" && Number.isFinite(bodyValue) ? bodyValue : undefined;
  const seconds = Number(headerValue);
  const fromHeader = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : undefined;
  const ms = fromBody ?? fromHeader;
  return ms !== undefined && ms > 0 ? Math.min(ms, 24 * 60 * 60 * 1000) : undefined;
}

/**
 * Converts anything thrown (Axios error, ApiError, plain Error) into an ApiError.
 * Backend messages are shown only for client errors (4xx); 5xx always uses a generic message
 * so stack traces or internal details never reach the screen.
 */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (axios.isCancel(error)) return new ApiError("cancelled", FALLBACK.cancelled);

  if (axios.isAxiosError(error)) {
    const err = error as AxiosError<BackendErrorBody>;

    if (!err.response) {
      if (err.code === "ECONNABORTED" || err.code === "ETIMEDOUT") {
        return new ApiError("timeout", FALLBACK.timeout);
      }
      return new ApiError("network", FALLBACK.network);
    }

    const { status, data } = err.response;
    const kind = kindFromStatus(status);
    const body = data && typeof data === "object" ? data : undefined;
    if (kind === "server") {
      return new ApiError("server", FALLBACK.server, status, undefined, asText(body?.code, 60));
    }

    const fieldErrors: FieldErrors = {};
    const errors = Array.isArray(body?.errors)
  ? body.errors
  : [];

for (const item of errors) {
  const field = asText(item?.field, 60);
  const text = asText(item?.message);

  if (field && text) {
    fieldErrors[field] = text;
  }
}

const backendMessage = asText(body?.message);
    return new ApiError(
      kind,
      backendMessage ?? FALLBACK[kind],
      status,
      Object.keys(fieldErrors).length ? fieldErrors : undefined,
      asText(body?.code, 60),
      retryAfterMs(body?.retryAfter, err.response.headers?.["retry-after"])
    );
  }

  return new ApiError("unknown", FALLBACK.unknown);
}

/** Convenience for screens: `Alert.alert("Couldn't submit", getErrorMessage(e))`. */
export const getErrorMessage = (error: unknown): string => toApiError(error).message;
