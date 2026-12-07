import { ApiError, toApiError } from "@/services/api/apiError";

export const rupees = (paise: number | null): string =>
  paise === null ? "—" : `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: paise % 100 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`;

export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : iso;
}

export function formatSlot(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

export function formatClock(t: number | null): string {
  return t === null ? "" : new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function formatDateTime(t: number | null): string {
  return t === null ? "" : `${new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${formatClock(t)}`;
}

export function formatMinutes(total: number): string {
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  return h ? `${h} h ${m} min` : `${m} min`;
}

export const label = (s: string): string => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/**
 * Message safe to show. The backend answers HTTP 500 for validation problems on chat and complaints (no 400 mapping),
 * so a server error is turned into the likely cause instead of "something went wrong on our side".
 */
export function visitError(error: unknown, whenServerError: string): string {
  const e = toApiError(error);
  if (e instanceof ApiError && e.kind === "server") return whenServerError;
  return e.message;
}
