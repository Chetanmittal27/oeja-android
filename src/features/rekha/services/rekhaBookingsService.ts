import { api } from "@/services/api/apiClient";

/**
 * Patient-side Rekha booking reads and cancel (stream B1). Verified in the web backend (routes/rekha.routes.js):
 *   GET  /rekha/pricing                      public. { pricing: { components{REKHA_HALF,REKHA_FULL,REKHA_EXTRA_30}{amountPaise,availableForBooking}, hourly{...} } }
 *   GET  /rekha/patients                     { patients[{ _id, name }] } (used only to show the patient's name; booking rows hold the patient id only)
 *   GET  /rekha/bookings                     { bookings[] } newest first. NOT paginated: the backend has no page/limit/cursor, so nothing is paged here.
 *   GET  /rekha/bookings/:id                 { booking }
 *   GET  /rekha/bookings/:id/timeline        { visitStatus, steps[{ eventId, step, occurredAt, note }], finalBill, ratings[], hasActiveEmergency }
 *   GET  /rekha/bookings/:id/meeting-code    { meetingCode } 404 until confirmed + worker assigned
 *   GET  /rekha/bookings/:id/payment-status  { bookingStatus, payments[] } booker only (others get 404)
 *   POST /rekha/bookings/:id/cancel          200 { booking } | 202 | 409 { code: INSTANT_BOOKING_NO_CANCEL } | 404 once the visit has started
 * Responses are reduced to what the screens show. Never log them or the meeting code: they hold personal and health data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const time = (v: unknown): number | null => {
  const raw = str(v);
  if (!raw) return null;
  const t = new Date(raw).getTime();
  return Number.isFinite(t) ? t : null;
};
const enc = encodeURIComponent;

/* ---------------- types ---------------- */

export interface RkWorker {
  id: string;
  name: string;
  photoUrl: string;
  languages: string[];
  skills: string[];
  locality: string;
  ratingAvg: number;
  ratingCount: number;
  trips: number;
  policeVerified: boolean;
  backgroundChecked: boolean;
  trainingCompleted: boolean;
  isOejaHero: boolean;
}
export interface RkGps { lat: number; lng: number; updatedAt: number | null }
export interface RkFinalBill { totalPaise: number; upfrontPaidPaise: number; balanceDuePaise: number; refundDuePaise: number }
export interface RkBooking {
  id: string;
  patientId: string;
  hospitalName: string;
  hospitalAddress: string;
  gates: string[];
  department: string;
  date: string;
  slotStart: string;
  offsetMinutes: number;
  /** Visit start as a UTC timestamp (date + slot - hospital offset). */
  startsAt: number | null;
  durationCode: string;
  durationMinutes: number | null;
  serviceType: string;
  bookingMode: string;
  expectedHours: number | null;
  status: string;
  visitStatus: string;
  assignmentState: string;
  assignmentOfferCount: number;
  expiresAt: number | null;
  lockTimeAt: number | null;
  notes: string;
  pickup: string;
  drop: string;
  travelMode: string;
  /** True once a worker is attached (the backend also sends a bare card when worker details are unavailable). */
  hasWorker: boolean;
  worker: RkWorker | null;
  totalPaise: number | null;
  estimatedFullTotalPaise: number | null;
  components: { label: string; amountPaise: number }[];
  gps: RkGps | null;
  tripStartedAt: number | null;
  tripEndedAt: number | null;
  coverStatus: string;
  finalBill: RkFinalBill | null;
  hasActiveEmergency: boolean;
  createdAt: number | null;
}
export interface RkTimelineStep { id: string; key: string; at: number | null; note: string }
export interface RkTimeline { visitStatus: string; steps: RkTimelineStep[]; rated: boolean; hasActiveEmergency: boolean; finalBill: RkFinalBill | null }
export interface RkPayment { state: string; captureState: string; amountPaise: number; capturedAmountPaise: number; refundedAmountPaise: number }
export interface RkPaymentStatus { bookingStatus: string; payments: RkPayment[] }
export interface RkServicePrice { code: "half" | "full" | "hourly" | "report_pickup" | "park_walk"; label: string; detail: string; amountPaise: number; unit: string }

/* ---------------- parsing ---------------- */

function parseWorker(raw: unknown): { has: boolean; worker: RkWorker | null } {
  const w = obj(raw);
  if (!Object.keys(w).length) return { has: false, worker: null };
  const name = str(w.name);
  if (!str(w.id) && !name) return { has: true, worker: null };
  return {
    has: true,
    worker: {
      id: str(w.id),
      name: name || "Rekha worker",
      photoUrl: /^https:\/\//i.test(str(w.photoUrl)) ? str(w.photoUrl) : "",
      languages: strs(w.languages),
      skills: strs(w.skills),
      locality: str(w.locality),
      ratingAvg: num(w.ratingAvg) ?? 0,
      ratingCount: num(w.ratingCount) ?? 0,
      trips: num(w.completedTripsCount) ?? 0,
      policeVerified: w.policeVerified === true,
      backgroundChecked: w.backgroundChecked === true,
      trainingCompleted: w.trainingCompleted === true,
      isOejaHero: w.isOejaHero === true
    }
  };
}

function parseFinalBill(raw: unknown): RkFinalBill | null {
  const f = obj(raw);
  if (!f.computedAt) return null;
  return {
    totalPaise: num(f.totalAmountPaise) ?? 0,
    upfrontPaidPaise: num(f.upfrontPaidPaise) ?? 0,
    balanceDuePaise: num(f.balanceDuePaise) ?? 0,
    refundDuePaise: num(f.refundDuePaise) ?? 0
  };
}

function startsAtOf(date: string, slot: string, offset: number): number | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const s = /^(\d{2}):(\d{2})$/.exec(slot);
  return d && s ? Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(s[1]), Number(s[2])) - offset * 60_000 : null;
}

function addressLine(a: unknown): string {
  const r = obj(a);
  return [str(r.line1), str(r.line2), str(r.city), [str(r.state), str(r.pinCode)].filter(Boolean).join(" ")].filter(Boolean).join(", ");
}

/** Returns null for a row without an id, so one malformed row never blanks the whole list. */
function parseBooking(raw: unknown): RkBooking | null {
  const b = obj(raw);
  const id = str(b._id);
  if (!id) return null;
  const hospital = obj(b.hospital);
  const snap = obj(b.priceSnapshot);
  const offset = num(b.slotOffsetMinutes) ?? 330;
  const date = str(b.date);
  const slotStart = str(b.slotStart);
  const { has, worker } = parseWorker(b.helper);
  const timer = obj(b.tripTimer);
  const gps = obj(timer.lastKnownGps);
  const lat = num(gps.lat);
  const lng = num(gps.lng);
  const patient = obj(b.patient);
  return {
    id,
    patientId: str(b.patient) || str(patient._id),
    hospitalName: str(hospital.name),
    hospitalAddress: addressLine(hospital.address),
    gates: strs(hospital.gates),
    department: str(b.department),
    date,
    slotStart,
    offsetMinutes: offset,
    startsAt: startsAtOf(date, slotStart, offset),
    durationCode: str(b.durationCode),
    durationMinutes: num(b.durationMinutes),
    serviceType: str(b.serviceType),
    bookingMode: str(b.bookingMode),
    expectedHours: num(b.expectedHours),
    status: str(b.status),
    visitStatus: str(b.visitStatus),
    assignmentState: str(b.assignmentState),
    assignmentOfferCount: num(b.assignmentOfferCount) ?? 0,
    expiresAt: time(b.expiresAt),
    lockTimeAt: time(b.lockTimeAt),
    notes: str(b.notes),
    pickup: str(obj(b.pickupAddress).text),
    drop: str(obj(b.dropAddress).text),
    travelMode: str(b.preferredTravelMode),
    hasWorker: has,
    worker,
    totalPaise: num(snap.totalAmountPaise),
    estimatedFullTotalPaise: num(snap.estimatedFullTotalPaise),
    components: arr(snap.components).flatMap((c) => {
      const amount = num(c.amountPaise);
      return amount === null ? [] : [{ label: str(c.label) || str(c.code).replace(/^REKHA_/, "").replace(/_/g, " ").toLowerCase(), amountPaise: amount }];
    }),
    gps: lat !== null && lng !== null ? { lat, lng, updatedAt: time(gps.updatedAt) } : null,
    tripStartedAt: time(timer.startedAt),
    tripEndedAt: time(timer.endedAt),
    coverStatus: str(obj(b.insurance).coverStatus),
    finalBill: parseFinalBill(b.finalBill),
    hasActiveEmergency: b.hasActiveEmergency === true,
    createdAt: time(b.createdAt)
  };
}

/* ---------------- service ---------------- */

export const rekhaBookingsService = {
  async list(): Promise<RkBooking[]> {
    const data = obj(await api.get<unknown>("/rekha/bookings"));
    return arr(data.bookings).flatMap((row) => {
      const parsed = parseBooking(row);
      return parsed ? [parsed] : [];
    });
  },

  async get(id: string): Promise<RkBooking> {
    const data = obj(await api.get<unknown>(`/rekha/bookings/${enc(id)}`));
    const parsed = parseBooking(data.booking);
    if (!parsed) throw new Error("Unexpected response");
    return parsed;
  },

  async timeline(id: string): Promise<RkTimeline> {
    const d = obj(await api.get<unknown>(`/rekha/bookings/${enc(id)}/timeline`));
    return {
      visitStatus: str(d.visitStatus),
      steps: arr(d.steps).flatMap((s, i) => (str(s.step) ? [{ id: str(s.eventId) || `${str(s.step)}-${i}`, key: str(s.step), at: time(s.occurredAt), note: str(s.note) }] : [])),
      rated: arr(d.ratings).some((r) => str(r.direction) === "booker_to_helper"),
      hasActiveEmergency: d.hasActiveEmergency === true,
      finalBill: parseFinalBill(d.finalBill)
    };
  },

  /** Null when the backend says there is no code yet (404). Any other failure throws so the screen can say "unavailable". Never log the result. */
  async meetingCode(id: string): Promise<string | null> {
    try {
      const d = obj(await api.get<unknown>(`/rekha/bookings/${enc(id)}/meeting-code`));
      return /^\d{4}$/.test(str(d.meetingCode)) ? str(d.meetingCode) : null;
    } catch (error) {
      if ((error as { status?: number })?.status === 404) return null;
      throw error;
    }
  },

  async paymentStatus(id: string): Promise<RkPaymentStatus> {
    const d = obj(await api.get<unknown>(`/rekha/bookings/${enc(id)}/payment-status`));
    return {
      bookingStatus: str(d.bookingStatus),
      payments: arr(d.payments).map((p) => ({
        state: str(p.state),
        captureState: str(p.captureState),
        amountPaise: num(p.amountPaise) ?? 0,
        capturedAmountPaise: num(p.capturedAmountPaise) ?? 0,
        refundedAmountPaise: num(p.refundedAmountPaise) ?? 0
      }))
    };
  },

  /** patient id -> name, only for people this account may book for. */
  async patientNames(): Promise<Record<string, string>> {
    const d = obj(await api.get<unknown>("/rekha/patients"));
    const out: Record<string, string> = {};
    for (const p of arr(d.patients)) if (str(p._id) && str(p.name)) out[str(p._id)] = str(p.name);
    return out;
  },

  async cancel(id: string): Promise<void> {
    await api.post(`/rekha/bookings/${enc(id)}/cancel`);
  },

  /** Only services the backend prices and the app can book: half/full day packages and the hourly rate with its two add-on services. */
  async servicePrices(): Promise<RkServicePrice[]> {
    const pricing = obj(obj(await api.get<unknown>("/rekha/pricing")).pricing);
    const comps = obj(pricing.components);
    const hourly = obj(pricing.hourly);
    const out: RkServicePrice[] = [];
    const half = obj(comps.REKHA_HALF);
    const full = obj(comps.REKHA_FULL);
    if (half.availableForBooking !== false && (num(half.amountPaise) ?? 0) > 0) out.push({ code: "half", label: "Half-day hospital visit", detail: "A Rekha stays with you for a half-day hospital visit.", amountPaise: num(half.amountPaise) as number, unit: "" });
    if (full.availableForBooking !== false && (num(full.amountPaise) ?? 0) > 0) out.push({ code: "full", label: "Full-day hospital visit", detail: "A Rekha stays with you for a full-day hospital visit.", amountPaise: num(full.amountPaise) as number, unit: "" });
    const longRate = num(hourly.overThreeHoursDayPaise);
    const shortRate = num(hourly.upToThreeHoursDayPaise);
    const from = [longRate, shortRate].filter((v): v is number => v !== null && v > 0);
    if (from.length) {
      const night = num(hourly.nightStartHour);
      out.push({
        code: "hourly",
        label: "Hourly companion",
        detail: shortRate && longRate ? `Day rate ${rupeesShort(shortRate)} per hour up to 3 hours, ${rupeesShort(longRate)} per hour beyond.${night !== null ? " Night rates apply later in the day." : ""}` : "Pay by the hour.",
        amountPaise: Math.min(...from),
        unit: "/hour"
      });
    }
    const addons = obj(hourly.addonPricesPaise);
    const report = num(addons.report_pickup);
    const park = num(addons.park_walk);
    if (report && report > 0) out.push({ code: "report_pickup", label: "Report collection", detail: "Collect your reports from the hospital or lab.", amountPaise: report, unit: "" });
    if (park && park > 0) out.push({ code: "park_walk", label: "Park walk", detail: "A companion for a walk in the park.", amountPaise: park, unit: "" });
    return out;
  }
};

function rupeesShort(paise: number): string {
  return `₹${(paise / 100).toFixed(paise % 100 === 0 ? 0 : 2)}`;
}

/* ---------------- state mapping (single place) ---------------- */

/**
 * Real enums (backend constants/rekha.js, models/RekhaBooking.js):
 *   status:      pending_payment | confirmed | cancelled | expired | unfulfilled
 *   visitStatus: unassigned | assigned | on_the_way | met_patient | checked_in | at_hospital | in_queue |
 *                in_progress | test_done | leaving | service_ended | completed | closed   (null on very old rows)
 *   assignmentState: not_started | pending | offered | assigned | unfulfilled
 *
 * Categories shown in My Bookings:
 *   Cancelled = status cancelled | expired | unfulfilled, or pending_payment whose hold (expiresAt) has passed.
 *   Completed = status confirmed and visitStatus service_ended | completed | closed.
 *   Active    = status confirmed and the visit has begun: visitStatus on_the_way .. leaving (anything not listed in the other groups).
 *   Upcoming  = pending_payment inside its hold, or status confirmed with visitStatus unassigned | assigned | empty.
 */
export type BookingCategory = "active" | "upcoming" | "completed" | "cancelled";
const WAITING_VISIT = ["", "unassigned", "assigned"];
export const ENDED_VISIT = ["service_ended", "completed", "closed"];
/** Visit states in which a worker is with (or travelling to) the patient. */
export const IN_VISIT = ["on_the_way", "met_patient", "checked_in", "at_hospital", "in_queue", "in_progress", "test_done", "leaving"];

export function categorize(b: Pick<RkBooking, "status" | "visitStatus" | "expiresAt">, now = Date.now()): BookingCategory {
  if (b.status === "cancelled" || b.status === "expired" || b.status === "unfulfilled") return "cancelled";
  if (b.status === "pending_payment") return b.expiresAt !== null && b.expiresAt <= now ? "cancelled" : "upcoming";
  if (b.status !== "confirmed") return "cancelled";
  if (ENDED_VISIT.includes(b.visitStatus)) return "completed";
  if (WAITING_VISIT.includes(b.visitStatus)) return "upcoming";
  return "active";
}

export const CATEGORY_LABEL: Record<BookingCategory, string> = { active: "Active", upcoming: "Upcoming", completed: "Completed", cancelled: "Cancelled" };

export type PillTone = "green" | "red" | "amber" | "blue" | "grey";
export const VISIT_LABEL: Record<string, string> = {
  assigned: "Worker assigned",
  on_the_way: "Worker on the way",
  met_patient: "Worker met the patient",
  checked_in: "Checked in with worker",
  at_hospital: "At the hospital",
  in_queue: "In the queue",
  in_progress: "Visit in progress",
  test_done: "Tests done",
  leaving: "Leaving the hospital",
  service_ended: "Visit ended",
  completed: "Visit completed",
  closed: "Closed"
};

export function displayStatus(b: RkBooking, now = Date.now()): { label: string; tone: PillTone } {
  if (b.status === "cancelled") return { label: "Cancelled", tone: "grey" };
  if (b.status === "unfulfilled") return { label: "No worker found", tone: "red" };
  if (b.status === "expired" || (b.status === "pending_payment" && b.expiresAt !== null && b.expiresAt <= now)) return { label: "Expired", tone: "grey" };
  if (b.status === "pending_payment") return { label: "Payment pending", tone: "amber" };
  if (b.status !== "confirmed") return { label: b.status.replace(/_/g, " ") || "Unknown", tone: "grey" };
  if (ENDED_VISIT.includes(b.visitStatus)) return { label: b.visitStatus === "closed" ? "Closed" : "Completed", tone: "green" };
  if (VISIT_LABEL[b.visitStatus] && b.visitStatus !== "assigned") return { label: VISIT_LABEL[b.visitStatus], tone: "blue" };
  if (b.visitStatus === "assigned" && b.hasWorker) return { label: "Worker assigned", tone: "green" };
  return { label: "Finding a worker", tone: "amber" };
}

export type CancelEligibility =
  | { kind: "allowed"; paid: boolean; note: string }
  | { kind: "locked"; code: "INSTANT_BOOKING_NO_CANCEL" | "VISIT_STARTED" | "CLOSED"; note: string };

/** Mirrors the backend rules (rekhaBooking.controller cancel + rekhaRefund.service); the server still decides. */
export function cancelEligibility(b: RkBooking, now = Date.now()): CancelEligibility | null {
  const category = categorize(b, now);
  if (category === "cancelled") return null;
  if (b.status === "pending_payment") return { kind: "allowed", paid: false, note: "This booking has not been paid for, so nothing will be charged or refunded." };
  if (b.status !== "confirmed") return null;
  if (b.bookingMode === "instant") return { kind: "locked", code: "INSTANT_BOOKING_NO_CANCEL", note: "Instant bookings cannot be cancelled after confirmation. Contact Oeja support for an emergency exception." };
  if (!WAITING_VISIT.includes(b.visitStatus)) return { kind: "locked", code: category === "completed" ? "CLOSED" : "VISIT_STARTED", note: category === "completed" ? "This visit is finished." : "The visit has already started, so it can no longer be cancelled." };
  return { kind: "allowed", paid: true, note: "Cancelling early earns a larger refund than cancelling close to the visit. Oeja works out the refund under its refund policy when you cancel, and the refund status appears here afterwards." };
}

/** Human text for the payment-status states returned by the backend. */
export function paymentStateLabel(p: RkPayment): string {
  switch (p.state) {
    case "captured": return "Paid";
    case "authorized": return "Payment authorised";
    case "failed": return "Payment failed";
    case "order_pending":
    case "order_created": return "Payment not completed";
    case "refund_pending": return "Refund in progress";
    case "partially_refunded": return "Partly refunded";
    case "refunded": return "Refunded";
    case "reconciliation_required": return "Payment being checked by Oeja";
    default: return p.state.replace(/_/g, " ") || "Unknown";
  }
}

/** "3 min ago" style label for a past timestamp. */
export function minutesAgo(t: number | null, now = Date.now()): string {
  if (t === null) return "";
  const mins = Math.max(0, Math.round((now - t) / 60_000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 24 * 60) return `${Math.floor(mins / 60)} h ago`;
  return `${Math.floor(mins / (24 * 60))} d ago`;
}

/** The booking a landing screen should highlight: a visit under way first, then the soonest upcoming paid booking. */
export function pickFeatured(list: RkBooking[], now = Date.now()): RkBooking | null {
  const active = list.find((b) => categorize(b, now) === "active");
  if (active) return active;
  const upcoming = list
    .filter((b) => categorize(b, now) === "upcoming")
    .sort((a, b) => (a.startsAt ?? Number.MAX_SAFE_INTEGER) - (b.startsAt ?? Number.MAX_SAFE_INTEGER));
  return upcoming.find((b) => b.status === "confirmed") ?? upcoming[0] ?? null;
}
