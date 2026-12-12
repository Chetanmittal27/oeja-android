import { api, http, type IsolatedRequestConfig } from "@/services/api/apiClient";
import { appendDocument } from "@/services/api/appendDocument";
import type {
  BookablePatient, RazorpayCallback, RekhaBooking, RekhaCreateBody, RekhaDurationOption, RekhaEstimate, RekhaFinalBill, RekhaHospital,
  RekhaPaymentOrder, RekhaPaymentState, RekhaPricing, RekhaServiceType, RekhaSlot, RekhaTimeline, RekhaWorker, VisitDuration
} from "@/features/rekha/types/rekhaTypes";

/**
 * Rekha API, verified in the web backend (routes/rekha.routes.js, routes/hospital.routes.js). All Patient role unless noted.
 *   GET  /hospitals?search                   { hospitals: [ { _id, name, timeZone, address{...}, departments[{name,enabled}], gates[], bookingConfig{visitDurations[{code,label,minutes}]} } ] }  Rekha-enabled only, public
 *   GET  /rekha/pricing                      { pricing: { components{REKHA_HALF,REKHA_FULL}, hourly{...} } }  public
 *   POST /rekha/pricing/estimate             { estimate{ upfrontTotalPaise, estimatedFullTotalPaise, ... } }  public, hourly flow only
 *   GET  /rekha/patients                     { patients: [ { _id, name, age } ] }  people the user may book for (own + canBook grants)
 *   GET  /rekha/slots?hospitalId&date&department&duration   { slots: [ { start, end, offsetMinutes, offsetLabel, remainingCapacity } ] }
 *   GET  /rekha/workers?serviceType          { workers: [ public worker cards ] }
 *   POST /rekha/bookings                     header Idempotency-Key; 201/200 { booking }, 202 { booking, retryAfterMs } while a package slot is being reserved
 *   POST /rekha/bookings/:id/payment-orders  header Idempotency-Key -> { payment, order{id,amount,currency}, keyId }  (booker only)
 *   POST /rekha/bookings/:id/payments/verify { razorpay_order_id, razorpay_payment_id, razorpay_signature }
 *   GET  /rekha/bookings/:id/payment-status  { bookingStatus, payments[{state,captureState,amountPaise,capturedAmountPaise}] }
 *   POST /upload                             multipart field "file" (PDF/JPEG/PNG, 10 MB) -> { url }
 *   GET  /rekha/bookings, /:id, /:id/timeline, /:id/meeting-code; POST /:id/cancel, /:id/ratings
 * Responses are checked at runtime and reduced to what the screens show. Never log them: they hold personal and health data.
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
    durations,
    timeZone: str(h.timeZone)
  };
}

function parseBooking(b: Raw): RekhaBooking {
  const id = str(b._id);
  if (!id) bad();
  const hospital = obj(b.hospital);
  const hospitalAddress = obj(hospital.address);
  const patientRaw = b.patient;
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
    patientId: typeof patientRaw === "string" ? patientRaw : str(obj(patientRaw)._id),
    hospitalId: str(hospital._id) || (typeof b.hospital === "string" ? b.hospital : ""),
    hospitalName: str(hospital.name),
    hospitalAddress: [str(hospitalAddress.line1), str(hospitalAddress.line2), str(hospitalAddress.city), str(hospitalAddress.state), str(hospitalAddress.pinCode)].filter(Boolean).join(", "),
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
    durationMinutes: num(b.durationMinutes),
    notes: str(b.notes),
    pickupText: str(obj(b.pickupAddress).text),
    dropText: str(obj(b.dropAddress).text),
    preferredTravelMode: str(b.preferredTravelMode),
    addons: arr(b.addons).flatMap((a) => (str(a.code) ? [{ code: str(a.code), label: str(a.label) || str(a.code).replace(/_/g, " "), amountPaise: num(a.amountPaise) ?? 0 }] : [])),
    estimatedFullPaise: num(snap.estimatedFullTotalPaise),
    assignmentState: str(b.assignmentState),
    selectedHelperName: str(obj(b.selectedHelper).name),
    createdAt: time(b.createdAt),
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

function parseWorker(w: Raw): RekhaWorker {
  const id = str(w.id);
  const name = str(w.name);
  if (!id || !name) bad();
  return {
    id,
    name,
    locality: str(w.locality) || undefined,
    ratingAvg: num(w.ratingAvg) ?? undefined,
    ratingCount: num(w.ratingCount) ?? 0,
    completedTrips: num(w.completedTripsCount) ?? 0,
    city: str(w.city),
    languages: strs(w.languages),
    isOnline: w.isOnline === true,
    policeVerified: w.policeVerified === true,
    backgroundChecked: w.backgroundChecked === true,
    trainingCompleted: w.trainingCompleted === true
  };
}

function parseEstimate(e: Raw): RekhaEstimate {
  const upfront = num(e.upfrontTotalPaise);
  const full = num(e.estimatedFullTotalPaise);
  if (upfront === null || full === null) return bad();
  return {
    expectedHours: num(e.expectedHours) ?? 0,
    upfrontHours: num(e.upfrontHours) ?? 0,
    upfrontServiceFeePaise: num(e.upfrontServiceFeePaise) ?? 0,
    estimatedServiceFeePaise: num(e.estimatedServiceFeePaise) ?? 0,
    addons: arr(e.addons).map((a) => ({ code: str(a.code), label: str(a.label), amountPaise: num(a.amountPaise) ?? 0 })),
    addonsPaise: num(e.addonsPaise) ?? 0,
    tripProtectionFeePaise: num(e.tripProtectionFeePaise) ?? 0,
    upfrontTotalPaise: upfront,
    estimatedFullTotalPaise: full
  };
}

function parsePaymentRows(v: unknown): RekhaPaymentState["payments"] {
  return arr(v).map((p) => ({
    state: str(p.state),
    captureState: str(p.captureState),
    amountPaise: num(p.amountPaise) ?? 0,
    capturedAmountPaise: num(p.capturedAmountPaise) ?? 0,
    refundedAmountPaise: num(p.refundedAmountPaise) ?? 0
  }));
}

/** What POST /rekha/bookings returned: `pending` while a package slot is still being reserved (HTTP 202, no hold time yet). */
export interface CreateBookingResult { booking: RekhaBooking; pending: boolean; retryAfterMs: number }

export const rekhaService = {
  async hospitals(search = "", signal?: AbortSignal): Promise<RekhaHospital[]> {
    const term = search.trim();
    const config: IsolatedRequestConfig = {
      signal,
      skipAppSession: true,
      params: term ? { search: term.slice(0, 100) } : undefined,
    };
    const data = obj(await api.get<unknown>("/hospitals", config));
    if (!Array.isArray(data.hospitals)) return bad();
    const hospitals = arr(data.hospitals).filter((record) => str(record._id) && str(record.name)).map(parseHospital);
    if (data.hospitals.length && !hospitals.length) return bad();
    return hospitals;
  },

  async pricing(): Promise<RekhaPricing> {
    const pricing = obj(obj(await api.get<unknown>("/rekha/pricing")).pricing);
    const comps = obj(pricing.components);
    const hourly = obj(pricing.hourly);
    const prices = obj(hourly.addonPricesPaise);
    return {
      halfPaise: num(obj(comps.REKHA_HALF).amountPaise),
      fullPaise: num(obj(comps.REKHA_FULL).amountPaise),
      hourly: {
        upToThreeDayPaise: num(hourly.upToThreeHoursDayPaise),
        upToThreeNightPaise: num(hourly.upToThreeHoursNightPaise),
        overThreeDayPaise: num(hourly.overThreeHoursDayPaise),
        overThreeNightPaise: num(hourly.overThreeHoursNightPaise),
        thresholdHours: num(hourly.prepayThresholdHours),
        nightStartHour: num(hourly.nightStartHour),
        nightEndHour: num(hourly.nightEndHour),
        tripProtectionPaise: num(hourly.tripProtectionFeePaise),
        addonPaise: Object.fromEntries(Object.entries(prices).flatMap(([k, v]) => (num(v) === null ? [] : [[k, num(v) as number]])))
      }
    };
  },

  async estimate(input: { date: string; slotStart: string; offsetMinutes: number; expectedHours: number; serviceType: RekhaServiceType; addons: RekhaServiceType[] }): Promise<RekhaEstimate> {
    const data = obj(await api.post<unknown>("/rekha/pricing/estimate", input));
    return parseEstimate(obj(data.estimate));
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

  /**
   * Creates the booking. The same `key` with the same body returns the same booking (200), or 202 while a package slot is
   * still being reserved. A different body needs a different key (the backend answers 409 otherwise).
   */
  async createBooking(body: RekhaCreateBody, key: string): Promise<CreateBookingResult> {
    const res = await http.post<unknown>("/rekha/bookings", body, { headers: { "Idempotency-Key": key } });
    const data = obj(res.data);
    const booking = parseBooking(obj(data.booking));
    const pending = res.status === 202 || booking.expiresAt === null;
    return { booking, pending, retryAfterMs: Math.min(5000, Math.max(500, num(data.retryAfterMs) ?? 1000)) };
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
    const data = obj(await api.get<unknown>("/rekha/workers", { params: { serviceType, excludeHelperId } }));
    return arr(data.workers).flatMap((w) => {
      try { return [parseWorker(w)]; } catch { return []; }
    });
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
    return { bookingStatus: str(d.bookingStatus), payments: parsePaymentRows(d.payments) };
  },

  /** One order per booking: always call with the booking's stored key (see bookingStore.orderKeyFor). */
  async createPaymentOrder(bookingId: string, key: string): Promise<RekhaPaymentOrder> {
    const res = await http.post<unknown>(`/rekha/bookings/${encodeURIComponent(bookingId)}/payment-orders`, {}, { headers: { "Idempotency-Key": key } });
    const d = obj(res.data);
    const order = obj(d.order);
    const keyId = str(d.keyId);
    const amount = num(order.amount);
    // The key id is Razorpay's public id (rzp_test_ / rzp_live_). Anything else is not a checkout key.
    if (!str(order.id) || amount === null || !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId)) bad();
    return { orderId: str(order.id), amountPaise: amount ?? 0, currency: str(order.currency) || "INR", keyId, reused: res.status === 200 };
  },

  async verifyPayment(bookingId: string, cb: RazorpayCallback): Promise<void> {
    await api.post(`/rekha/bookings/${encodeURIComponent(bookingId)}/payments/verify`, {
      razorpay_order_id: cb.razorpay_order_id,
      razorpay_payment_id: cb.razorpay_payment_id,
      razorpay_signature: cb.razorpay_signature
    });
  },

  /** Uploads a PDF, JPEG or PNG (10 MB) and returns its https link. */
  async uploadDocument(file: { uri: string; name: string; mimeType?: string }): Promise<string> {
    const form = new FormData();
    await appendDocument(form, "file", file);
    const url = str(obj(await api.upload<unknown>("/upload", form)).url);
    if (!/^https:\/\//i.test(url)) bad();
    return url;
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

/** 90 -> "1 h 30 min", 240 -> "4 h". */
export function formatMinutes(minutes: number | null): string {
  if (minutes === null || minutes <= 0) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
}

/** Short human reference for a booking: the last 8 characters of its backend id (the backend has no separate reference number). */
export const bookingRef = (id: string) => `REK-${id.slice(-8).toUpperCase()}`;
