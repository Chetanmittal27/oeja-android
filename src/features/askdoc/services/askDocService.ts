import { zoomLink } from "@/features/care/services/zoomLink";
import { ApiError } from "@/services/api/apiError";
import { api, type IsolatedRequestConfig } from "@/services/api/apiClient";

export type AskDocSession = { scope: string; token?: string };
export type OtpTiming = { expiresInMs: number; resendAfterMs: number; delivery: "sms" | "development_log" };
export type GuestSession = AskDocSession & { token: string; expiresAt: number; name: string; phone: string };
export interface AskDocDoctor {
  id: string;
  name: string;
  specialty: string;
  experience: number | null;
  qualifications: string[];
  fee: number | null;
  rating: number | null;
  reviews: number | null;
  bio: string;
}

const states = ["preparing", "awaiting_payment", "paid", "confirming", "confirmed", "expired", "cancelled"] as const;
type CheckoutStatus = typeof states[number];
export interface AskDocCheckout {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  amount: number;
  status: CheckoutStatus;
  expiresAt: number;
  paymentUrl: string | null;
  appointment: { id: string; status: string; meetingLink: string | null; password: string } | null;
}

const publicRequest: IsolatedRequestConfig = { skipAppSession: true };
const guestRequest = (session: AskDocSession): IsolatedRequestConfig | undefined => session.token
  ? { ...publicRequest, headers: { Authorization: `Bearer ${session.token}` } } : undefined;

type Raw = Record<string, unknown>;
const object = (value: unknown): Raw =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Raw : {};
const text = (value: unknown): string => typeof value === "string" ? value.trim() : "";
const number = (value: unknown): number | null => typeof value === "number" && Number.isFinite(value) ? value : null;
const invalid = (): never => { throw new ApiError("server", "AskDoc returned incomplete information. Please refresh and try again."); };
function requireString(value: unknown) { return text(value) || invalid(); }
function id(value: unknown) {
  if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value)) return invalid();
  return value;
}

function knownUrl(value: unknown, domains: string[]): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      domains.some((domain) => url.hostname === domain || url.hostname.endsWith(`.${domain}`)) ? url.href : null;
  } catch {
    return null;
  }
}

function timing(value: Raw): OtpTiming {
  const { expiresInMs, resendAfterMs } = value;
  if (typeof expiresInMs !== "number" || !Number.isFinite(expiresInMs) || expiresInMs <= 0 ||
      typeof resendAfterMs !== "number" || !Number.isFinite(resendAfterMs) || resendAfterMs < 0) return invalid();
  return { expiresInMs, resendAfterMs, delivery: value.delivery === "development_log" ? "development_log" : "sms" };
}

function checkout(value: unknown): AskDocCheckout {
  const raw = object(value);
  const status = states.find((state) => state === raw.status);
  const amount = number(raw.amount);
  const expiresAt = Date.parse(text(raw.expiresAt));
  if (!status || amount === null || !Number.isSafeInteger(amount) || amount < 100 ||
      raw.currency !== "INR" || !Number.isFinite(expiresAt)) return invalid();
  const visit = object(raw.appointment);
  return {
    id: id(raw.id), doctorId: id(raw.doctorId), doctorName: requireString(raw.doctorName),
    specialty: text(raw.specialty), amount, status, expiresAt,
    paymentUrl: knownUrl(raw.paymentUrl, ["rzp.io", "razorpay.com"]),
    appointment: raw.appointment ? {
      id: id(visit.id), status: requireString(visit.status),
      meetingLink: zoomLink(visit.meetingLink), password: text(visit.password),
    } : null,
  };
}

export const askDocService = {
  async requestOtp(name: string, phone: string): Promise<{ registered: true } | ({ registered: false; guestId: string } & OtpTiming)> {
    const raw = object(await api.post<unknown>("/askdoc/init", { name, phone }, publicRequest));
    if (raw.isRegistered === true) return { registered: true };
    if (raw.isRegistered !== false) return invalid();
    return { registered: false, guestId: id(raw.guestId), ...timing(raw) };
  },
  async resendOtp(guestId: string): Promise<OtpTiming> {
    return timing(object(await api.post<unknown>("/askdoc/resend-otp", { guestId }, publicRequest)));
  },
  async verifyOtp(guestId: string, otp: string): Promise<GuestSession> {
    const startedAt = Date.now();
    const raw = object(await api.post<unknown>("/askdoc/verify-otp", { guestId, otp }, publicRequest));
    const guest = object(raw.guest);
    const expiresInMs = number(raw.expiresInMs);
    if (expiresInMs === null || expiresInMs <= 0 || id(guest._id) !== guestId) return invalid();
    return { scope: `guest-${guestId}-${startedAt}`, token: requireString(raw.token),
      expiresAt: startedAt + expiresInMs, name: requireString(guest.name), phone: requireString(guest.phone) };
  },
  async doctors(session: AskDocSession, signal?: AbortSignal): Promise<AskDocDoctor[]> {
    const raw = object(await api.get<unknown>("/askdoc/doctors/available", { ...guestRequest(session), signal }));
    if (!Array.isArray(raw.doctors)) return invalid();
    return raw.doctors.map((value) => {
      const doctor = object(value);
      return { id: id(doctor._id), name: `Dr. ${requireString(doctor.name).replace(/^dr\.?\s+/i, "")}`,
        specialty: text(doctor.specialization), experience: number(doctor.experienceYears),
        qualifications: Array.isArray(doctor.qualifications) ? doctor.qualifications.map(text).filter(Boolean) : [],
        fee: number(doctor.consultationFee), rating: number(doctor.averageRating), reviews: number(doctor.totalReviews),
        bio: text(doctor.bio) };
    });
  },
  async current(session: AskDocSession, signal?: AbortSignal) {
    const raw = object(await api.get<unknown>("/askdoc/checkout", { ...guestRequest(session), signal }));
    if (typeof raw.available !== "boolean" || !Object.hasOwn(raw, "checkout")) return invalid();
    return { preview: raw.preview === true, available: raw.available, checkout: raw.checkout === null ? null : checkout(raw.checkout) };
  },
  async start(session: AskDocSession, doctorId: string, symptoms: string) {
    return checkout(object(await api.post<unknown>("/askdoc/checkout", { doctorId, symptoms }, guestRequest(session))).checkout);
  },
  async cancel(session: AskDocSession, checkoutId: string) {
    return checkout(object(await api.post<unknown>(`/askdoc/checkout/${id(checkoutId)}/cancel`, {}, guestRequest(session))).checkout);
  },
  async confirm(session: AskDocSession, active: AskDocCheckout) {
    return checkout(object(await api.post<unknown>("/askdoc/select-doctor", { checkoutId: active.id, doctorId: active.doctorId },
      guestRequest(session))).checkout);
  },
};
