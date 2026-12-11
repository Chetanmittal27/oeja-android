import { api, type IsolatedRequestConfig } from "@/services/api/apiClient";
import type {
  BookablePatient, RekhaBooking, RekhaBookingDraft, RekhaDurationOption, RekhaFinalBill, RekhaHospital,
  RekhaHourlyBooking, RekhaHourlyQuote, RekhaPaymentState, RekhaPricing, RekhaServiceType, RekhaSlot, RekhaTimeline, RekhaWorker, VisitDuration
} from "@/features/rekha/types/rekhaTypes";

/**
 * Rekha API, verified in the web backend (routes/rekha.routes.js, routes/hospital.routes.js). All Patient role unless noted.
 *   GET  /hospitals                          { hospitals: [ { _id, name, address{line1,city,state}, departments[{name,enabled}], gates[], bookingConfig{visitDurations[{code,label,minutes}]} } ] }  Rekha-enabled only
 *   GET  /rekha/pricing                      { pricing: { components: { REKHA_HALF{amountPaise}, REKHA_FULL{amountPaise} } } }  public
 *   GET  /rekha/patients                     { patients: [ { _id, name, age } ] }  people the user may book for
 *   GET  /rekha/slots?hospitalId&date&department&duration   { slots: [ { start, end, offsetMinutes, offsetLabel, remainingCapacity } ] }
 *   POST /rekha/bookings                     header Idempotency-Key; body { patientId, hospitalId, department, date, slotStart, offsetMinutes, duration, notes } -> { booking }
 *   GET  /rekha/bookings                     { bookings: [ ... ] } newest first
 *   GET  /rekha/bookings/:id                 { booking: { _id, hospital{name,gates}, department, date, slotStart, slotOffsetMinutes, durationCode, status, visitStatus, expiresAt, priceSnapshot{totalAmountPaise,components[{code,label,amountPaise}]}, helper{name,ratingAvg,ratingCount,completedTripsCount,languages,policeVerified} } }
 *   GET  /rekha/bookings/:id/timeline        { visitStatus, steps[{step,occurredAt,note}], finalBill{...}, ratings[{direction,stars}], hasActiveEmergency }  Patient, Helper, Admin
 *   GET  /rekha/bookings/:id/meeting-code    { meetingCode } 404 until a helper is assigned
 *   GET  /rekha/bookings/:id/payment-status  { bookingStatus, payments[{state,amountPaise,capturedAmountPaise}] }  503 when payment infrastructure is not ready
 *   POST /rekha/bookings/:id/ratings         { stars 1-5, tags[], comment } -> { rating }
 * Responses are checked at runtime and reduced to what the screens show. Never log them: they hold personal and health data.
 * Not used: POST /rekha/pricing/estimate (hourly bookings only; these screens book half/full-day packages),
 * POST .../payment-orders and .../payments/verify (need a Razorpay checkout SDK this app does not include).
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(str).filter(Boolean) : []);
const bad = (): never => { throw new Error("Unexpected response"); };
const time = (v: unknown): number | null => {
  const t = new Date(str(v)).getTime();
  return Number.isFinite(t) ? t : null;
};

const DURATION_CODES: VisitDuration[] = ["half_day", "full_day"];

function parseHospital(h: Raw): RekhaHospital {
  const id = str(h._id);
  const name = str(h.name);
  if (!id || !name) bad();
  const address = obj(h.address);
  const durations: RekhaDurationOption[] = arr(obj(h.bookingConfig).visitDurations).flatMap((d) => {
    const code = str(d.code) as VisitDuration;
    const minutes = num(d.minutes);
    return DURATION_CODES.includes(code) && minutes ? [{ code, label: str(d.label) || code.replace("_", " "), minutes }] : [];
  });
  return {
    id,
    name,
    address: [str(address.line1), str(address.line2)].filter(Boolean).join(", "),
    city: [str(address.city), str(address.state)].filter(Boolean).join(", "),
    pinCode: str(address.pinCode),
    fullAddress: [str(address.line1), str(address.line2), str(address.city), [str(address.state), str(address.pinCode)].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    departments: arr(h.departments).filter((d) => d.enabled !== false).map((d) => str(d.name)).filter(Boolean),
    gates: strs(h.gates),
    durations
  };
}

function parseBooking(b: Raw): RekhaBooking {
  const id = str(b._id);
  if (!id) bad();
  const hospital = obj(b.hospital);
  const snap = obj(b.priceSnapshot);
  const date = str(b.date);
  const slotStart = str(b.slotStart);
  const offset = num(b.slotOffsetMinutes) ?? 330;
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const s = /^(\d{2}):(\d{2})$/.exec(slotStart);
  const helperRaw = obj(b.helper);
  const travel = obj(b.travelLog);
  const helperName = str(helperRaw.name);
  return {
    id,
    hospitalName: str(hospital.name),
    gates: strs(hospital.gates),
    department: str(b.department),
    date,
    slotStart,
    offsetMinutes: offset,
    durationCode: str(b.durationCode),
    status: str(b.status),
    bookingMode: str(b.bookingMode),
    serviceType: str(b.serviceType),
    expectedHours: num(b.expectedHours),
    helperId: str(helperRaw.id),
    travel: str(travel.mode) ? { mode: str(travel.mode), vehicleNumber: str(travel.vehicleNumber) } : null,
    visitStatus: str(b.visitStatus),
    chatMode: b.chatMode === "active" || b.chatMode === "read_only" ? b.chatMode : "waiting",
    chatUnreadCount: num(b.chatUnreadCount) ?? 0,
    startsAt: d && s ? Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(s[1]), Number(s[2])) - offset * 60_000 : null,
    expiresAt: time(b.expiresAt),
    totalPaise: num(snap.totalAmountPaise),
    components: arr(snap.components).flatMap((c) => {
      const amount = num(c.amountPaise);
      return amount === null ? [] : [{ label: str(c.label) || str(c.code).replace(/^REKHA_/, "").replace(/_/g, " ").toLowerCase(), amountPaise: amount }];
    }),
    helper: helperName
      ? {
          name: helperName,
          photoUrl: /^https:\/\//i.test(str(helperRaw.photoUrl)) ? str(helperRaw.photoUrl) : "",
          rating: num(helperRaw.ratingAvg) ?? 0,
          ratingCount: num(helperRaw.ratingCount) ?? 0,
          trips: num(helperRaw.completedTripsCount) ?? 0,
          languages: strs(helperRaw.languages),
          policeVerified: helperRaw.policeVerified === true
        }
      : null
  };
}

function parseFinalBill(raw: unknown): RekhaFinalBill | null {
  const f = obj(raw);
  if (!f.computedAt) return null;
  return {
    totalPaise: num(f.totalAmountPaise) ?? 0,
    upfrontPaidPaise: num(f.upfrontPaidPaise) ?? 0,
    balanceDuePaise: num(f.balanceDuePaise) ?? 0,
    refundDuePaise: num(f.refundDuePaise) ?? 0,
    actualMinutes: num(f.actualMinutes) ?? 0
  };
}

/** Same body (so the same idempotency key) on a retry; a changed body gets a new key, otherwise the backend answers 409. */
let lastAttempt: { fingerprint: string; key: string } | null = null;
function idempotencyKeyFor(body: unknown): string {
  const fingerprint = JSON.stringify(body);
  if (lastAttempt?.fingerprint !== fingerprint) {
    lastAttempt = { fingerprint, key: `oeja-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}` };
  }
  return lastAttempt.key;
}

export const rekhaService = {
  async hospitals(signal?: AbortSignal): Promise<RekhaHospital[]> {
    const config: IsolatedRequestConfig = { signal, skipAppSession: true };
    const data = obj(await api.get<unknown>("/hospitals", config));
    const records = data.hospitals;
    if (!Array.isArray(records)) return bad();
    const hospitals = arr(records).filter((record) => str(record._id) && str(record.name)).map(parseHospital);
    if (records.length && !hospitals.length) return bad();
    return hospitals;
  },

  async pricing(): Promise<RekhaPricing> {
    const comps = obj(obj(obj(await api.get<unknown>("/rekha/pricing")).pricing).components);
    return { halfPaise: num(obj(comps.REKHA_HALF).amountPaise), fullPaise: num(obj(comps.REKHA_FULL).amountPaise) };
  },

  async patients(): Promise<BookablePatient[]> {
    const data = obj(await api.get<unknown>("/rekha/patients"));
    return arr(data.patients).flatMap((p) => (str(p._id) ? [{ id: str(p._id), name: str(p.name) || "Patient", age: num(p.age) }] : []));
  },

  async slots(q: { hospitalId: string; date: string; department: string; duration: string }): Promise<RekhaSlot[]> {
    const data = obj(await api.get<unknown>("/rekha/slots", { params: q }));
    return arr(data.slots).flatMap((s) => {
      const start = str(s.start);
      const offset = num(s.offsetMinutes);
      return start && offset !== null ? [{ start, end: str(s.end), offsetMinutes: offset, offsetLabel: str(s.offsetLabel), remaining: num(s.remainingCapacity) ?? 0 }] : [];
    });
  },

  async createBooking(draft: RekhaBookingDraft): Promise<RekhaBooking> {
    const body = {
      patientId: draft.patientId,
      hospitalId: draft.hospitalId,
      department: draft.department,
      date: draft.date,
      slotStart: draft.slotStart,
      duration: draft.duration,
      ...(draft.offsetMinutes !== null ? { offsetMinutes: draft.offsetMinutes } : null),
      ...(draft.notes ? { notes: draft.notes } : null),
      pickupAddress: { text: draft.pickupAddress },
      dropAddress: { text: draft.dropAddress || draft.pickupAddress },
      ...(draft.preferredTravelMode ? { preferredTravelMode: draft.preferredTravelMode } : null)
    };
    const data = obj(await api.post<unknown>("/rekha/bookings", body, { headers: { "Idempotency-Key": idempotencyKeyFor(body) } }));
    return parseBooking(obj(data.booking));
  },

  async bookings(): Promise<RekhaBooking[]> {
    const data = obj(await api.get<unknown>("/rekha/bookings"));
    return arr(data.bookings).map(parseBooking);
  },

  async booking(id: string): Promise<RekhaBooking> {
    const data = obj(await api.get<unknown>(`/rekha/bookings/${encodeURIComponent(id)}`));
    return parseBooking(obj(data.booking));
  },

  async cancel(id: string): Promise<void> {
    await api.post(`/rekha/bookings/${encodeURIComponent(id)}/cancel`);
  },

  async workers(serviceType: RekhaServiceType, excludeHelperId?: string): Promise<RekhaWorker[]> {
    const data = await api.get<{ workers: RekhaWorker[] }>("/rekha/workers", { params: { serviceType, excludeHelperId } });
    return data.workers;
  },

  async estimateHourly(input: RekhaHourlyQuote) {
    const data = await api.post<{ estimate: { upfrontTotalPaise: number; estimatedFullTotalPaise: number } }>("/rekha/pricing/estimate", input);
    return data.estimate;
  },

  async createHourly(input: RekhaHourlyBooking): Promise<RekhaBooking> {
    const body = { ...input, duration: "hourly" };
    const result = await api.post<{ booking: Raw }>("/rekha/bookings", body, { headers: { "Idempotency-Key": idempotencyKeyFor(body) } });
    return parseBooking(obj(result.booking));
  },

  async timeline(id: string): Promise<RekhaTimeline> {
    const d = obj(await api.get<unknown>(`/rekha/bookings/${encodeURIComponent(id)}/timeline`));
    return {
      visitStatus: str(d.visitStatus),
      steps: arr(d.steps).flatMap((s) => (str(s.step) ? [{ key: str(s.step), at: time(s.occurredAt), note: str(s.note) }] : [])),
      finalBill: parseFinalBill(d.finalBill),
      rated: arr(d.ratings).some((r) => str(r.direction) === "booker_to_helper"),
      hasActiveEmergency: d.hasActiveEmergency === true
    };
  },

  /** Null until a helper is assigned (the backend answers 404). */
  async meetingCode(id: string): Promise<string | null> {
    try {
      const d = obj(await api.get<unknown>(`/rekha/bookings/${encodeURIComponent(id)}/meeting-code`));
      return str(d.meetingCode) || null;
    } catch {
      return null;
    }
  },

  async paymentStatus(id: string): Promise<RekhaPaymentState> {
    const d = obj(await api.get<unknown>(`/rekha/bookings/${encodeURIComponent(id)}/payment-status`));
    return {
      bookingStatus: str(d.bookingStatus),
      payments: arr(d.payments).map((p) => ({ state: str(p.state), amountPaise: num(p.amountPaise) ?? 0, capturedAmountPaise: num(p.capturedAmountPaise) ?? 0 }))
    };
  },

  async rate(id: string, stars: number, tags: string[], comment?: string): Promise<void> {
    await api.post(`/rekha/bookings/${encodeURIComponent(id)}/ratings`, { stars, tags: tags.slice(0, 8), ...(comment ? { comment } : null) });
  }
};

/* ---------- display helpers ---------- */

export const rupees = (paise: number | null) => (paise === null ? "—" : `₹${(paise / 100).toFixed(paise % 100 === 0 ? 0 : 2)}`);

export function formatSlot(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
}

export function formatClock(t: number | null): string {
  return t === null ? "" : new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

/** The next `count` calendar days from today, as YYYY-MM-DD (device-local calendar). */
export function upcomingDates(count: number): { iso: string; day: string; num: string }[] {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { iso, day: d.toLocaleDateString("en-IN", { weekday: "short" }).toUpperCase(), num: String(d.getDate()) };
  });
}
