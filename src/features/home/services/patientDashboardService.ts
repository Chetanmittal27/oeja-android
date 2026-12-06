import { api } from "@/services/api/apiClient";

/**
 * Patient dashboard API, verified in the web backend (all `protect`, Patient role unless noted):
 *   GET /patients/profile                   { user{firstName,lastName,...}, oejaId, address{city,zipCode,...}, ... }
 *   GET /appointments/my-appointments       [ { _id, date, timeSlot, status, doctor{ specialization, hospitalName, user{firstName,lastName} } } ]
 *   GET /rekha/bookings                     { bookings: [ { _id, date "YYYY-MM-DD", slotStart "HH:MM", slotOffsetMinutes, status, visitStatus, department, hospital{name}, helper{name} } ] }
 *   GET /vault/overview                     { accessiblePatients: [ { _id, isSelf, name } ], ... }
 *   GET /vault/records?patientId=           { records: [ { _id, title, type, source, createdAt } ] }  newest first
 *   GET /notifications                      any role. [ { _id, message, type, isRead, createdAt } ] latest 10
 *   PUT /notifications/:id/read             any role
 * Responses are checked at runtime and reduced to what the screens show. Never log them: they hold personal and health data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const fullName = (u: Raw) => `${str(u.firstName)} ${str(u.lastName)}`.trim();
const bad = (): never => { throw new Error("Unexpected response"); };

export interface DashProfile { firstName: string; name: string; location: string; oejaId: string }
export interface DashAppointment { id: string; doctorName: string; detail: string; startsAt: number | null; status: string }
export interface DashRekhaVisit { id: string; title: string; detail: string; helperName: string; helperRating: number; startsAt: number | null; status: string; visitStatus: string }
export interface DashRecord { id: string; title: string; type: string; source: string; createdAt: number | null }
export interface DashNotification { id: string; message: string; type: string; isRead: boolean; createdAt: number | null }
export interface DashMember { id: string; name: string; isSelf: boolean }

const time = (v: unknown): number | null => {
  const t = new Date(str(v)).getTime();
  return Number.isFinite(t) ? t : null;
};

/** Local start of an appointment from its date and an "HH:MM" slot; the slot may be free text, then only the day is used. */
function appointmentStart(dateRaw: unknown, slot: string): number | null {
  const d = new Date(str(dateRaw));
  if (Number.isNaN(d.getTime())) return null;
  const m = /^(\d{1,2}):(\d{2})/.exec(slot);
  if (m) d.setHours(Number(m[1]), Number(m[2]), 0, 0);
  return d.getTime();
}

/** Rekha bookings store a calendar date, a slot start and the UTC offset (minutes) of the hospital's time zone. */
function rekhaStart(date: string, slot: string, offsetMinutes: unknown): number | null {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const s = /^(\d{2}):(\d{2})$/.exec(slot);
  if (!d || !s) return null;
  const offset = typeof offsetMinutes === "number" && Number.isFinite(offsetMinutes) ? offsetMinutes : 330;
  return Date.UTC(Number(d[1]), Number(d[2]) - 1, Number(d[3]), Number(s[1]), Number(s[2])) - offset * 60_000;
}

const clean = (...parts: string[]) => parts.filter(Boolean).join(" · ");

export const patientDashboardService = {
  async profile(): Promise<DashProfile> {
    const data = obj(await api.get<unknown>("/patients/profile"));
    const user = obj(data.user);
    const name = fullName(user);
    if (!name) bad();
    const address = obj(data.address);
    return {
      firstName: str(user.firstName) || name,
      name,
      location: clean(str(address.city), str(address.zipCode)),
      oejaId: str(data.oejaId)
    };
  },

  async appointments(): Promise<DashAppointment[]> {
    const data = await api.get<unknown>("/appointments/my-appointments");
    return arr(data).map((a) => {
      const id = str(a._id);
      if (!id) bad();
      const doctor = obj(a.doctor);
      const doctorName = fullName(obj(doctor.user));
      return {
        id,
        doctorName: doctorName ? `Dr ${doctorName.replace(/^dr\.?\s+/i, "")}` : "Doctor",
        detail: clean(str(doctor.specialization), str(doctor.hospitalName)),
        startsAt: appointmentStart(a.date, str(a.timeSlot)),
        status: str(a.status)
      };
    });
  },

  async rekhaVisits(): Promise<DashRekhaVisit[]> {
    const data = obj(await api.get<unknown>("/rekha/bookings"));
    return arr(data.bookings).map((b) => {
      const id = str(b._id);
      if (!id) bad();
      const helper = obj(b.helper);
      const hospital = str(obj(b.hospital).name);
      const department = str(b.department);
      const rating = typeof helper.ratingAvg === "number" ? helper.ratingAvg : 0;
      return {
        id,
        title: `Rekha visit${hospital ? ` · ${hospital}` : ""}`,
        detail: department,
        helperName: str(helper.name),
        helperRating: rating,
        startsAt: rekhaStart(str(b.date), str(b.slotStart), b.slotOffsetMinutes),
        status: str(b.status),
        visitStatus: str(b.visitStatus)
      };
    });
  },

  /** The signed-in patient plus anyone who shared their Vault with them. */
  async members(): Promise<DashMember[]> {
    const data = obj(await api.get<unknown>("/vault/overview"));
    const list = arr(data.accessiblePatients).map((p) => ({ id: str(p._id), name: str(p.name) || "Family member", isSelf: p.isSelf === true }));
    const valid = list.filter((m) => m.id);
    // Own profile first, so the switcher always opens on "me".
    return valid.sort((a, b) => Number(b.isSelf) - Number(a.isSelf));
  },

  async records(patientId?: string): Promise<DashRecord[]> {
    const data = obj(await api.get<unknown>("/vault/records", patientId ? { params: { patientId } } : undefined));
    return arr(data.records).map((r) => {
      const id = str(r._id);
      if (!id) bad();
      return { id, title: str(r.title) || "Untitled record", type: str(r.type), source: str(r.source), createdAt: time(r.createdAt) };
    });
  },

  async notifications(): Promise<DashNotification[]> {
    const data = await api.get<unknown>("/notifications");
    return arr(data).map((n) => {
      const id = str(n._id);
      if (!id) bad();
      return { id, message: str(n.message), type: str(n.type) || "System", isRead: n.isRead === true, createdAt: time(n.createdAt) };
    });
  },

  async markNotificationRead(id: string): Promise<void> {
    await api.put(`/notifications/${encodeURIComponent(id)}/read`);
  }
};
