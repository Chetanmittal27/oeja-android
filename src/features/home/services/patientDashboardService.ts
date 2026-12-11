import { zoomLink } from "@/features/care/services/zoomLink";
import { api } from "@/services/api/apiClient";

/**
 * Patient dashboard API, verified in the web backend (all `protect`, Patient role unless noted):
 *   GET /patients/profile                   { user{firstName,lastName,...}, oejaId, address{city,zipCode,...}, ... }
 *   GET /appointments/my-appointments       [ { _id, date, timeSlot, status, doctor{ specialization, hospitalName, user{firstName,lastName} } } ]
 *   GET /rekha/bookings                     { bookings: [ { _id, date "YYYY-MM-DD", slotStart "HH:MM", slotOffsetMinutes, status, visitStatus, department, hospital{name}, helper{name} } ] }
 *   GET /vault/overview                     { accessiblePatients: [ { _id, isSelf, name } ], ... }
 *   GET /vault/records?patientId=           { records: [ { _id, title, type, source, createdAt } ] }  newest first
 *   GET /notifications                      any role. [ { _id, message, type, relatedId, isRead, createdAt } ] latest 10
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
export interface DashAppointment {
  id: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  hospital: string;
  designation: string;
  qualifications: string;
  detail: string;
  date: string;
  timeSlot: string;
  clinicAddress: string;
  testName: string;
  meetingLink: string;
  createdAt: number | null;
  mode: string;
  fee: number | null;
  durationMinutes: number | null;
  startsAt: number | null;
  status: string;
}
export type ConsultMode = "Online" | "Offline";
export interface BookingDoctor { id: string; name: string; specialty: string; hospital: string; fee: number | null; modes: ConsultMode[]; qualifications: string; experienceYears: number | null; rating: number; reviews: number; designation: string; bio: string; clinicAddress: string }
export interface AvailabilityDay { date: string; day: string; startTime: string; endTime: string; slots: string[]; bookedSlots: string[] }
export type AppointmentDuration = 5 | 10 | 15;
export interface AppointmentPrice { durationMinutes: AppointmentDuration; baseFee: number; additionalFee: number; totalFee: number }
export interface DoctorAvailability { modes: ConsultMode[]; days: AvailabilityDay[]; pricingOptions: AppointmentPrice[] }
export interface DashRekhaVisit { id: string; title: string; detail: string; helperName: string; helperRating: number; startsAt: number | null; status: string; visitStatus: string }
export interface DashRecord { id: string; title: string; type: string; source: string; createdAt: number | null }
export interface DashNotification { id: string; message: string; type: string; relatedId: string; isRead: boolean; createdAt: number | null }
export interface DashMember { id: string; name: string; isSelf: boolean }

const time = (v: unknown): number | null => {
  const t = new Date(str(v)).getTime();
  return Number.isFinite(t) ? t : null;
};

/** Clinic slots use the clinic's India time even when viewed on a device in another time zone. */
function appointmentStart(dateRaw: unknown, slot: string): number | null {
  const date = /^(\d{4})-(\d{2})-(\d{2})/.exec(str(dateRaw));
  if (!date) return null;
  const [year, month, day] = date.slice(1).map(Number);
  const clinicTime = /^(\d{1,2}):(\d{2})$/.exec(slot);
  if (!clinicTime || Number(clinicTime[1]) > 23 || Number(clinicTime[2]) > 59) return null;
  return Date.UTC(year, month - 1, day, Number(clinicTime[1]), Number(clinicTime[2])) - 330 * 60_000;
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
const doctorName = (user: Raw) => {
  const name = fullName(user).replace(/^dr\.?\s+/i, "");
  return name ? `Dr ${name}` : "Doctor";
};
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const modes = (value: unknown): ConsultMode[] => {
  const list = Array.isArray(value) ? value.filter((m): m is ConsultMode => m === "Online" || m === "Offline") : [];
  return list.length ? list : ["Online", "Offline"];
};
function formatClinicAddress(value: unknown): string {
  if (typeof value === "string") return value.trim();
  const address = obj(value);
  const parts = [
    str(address.line1) || str(address.street),
    str(address.line2) || str(address.area),
    str(address.city), str(address.state),
    str(address.pinCode) || str(address.pincode) || str(address.zipCode),
  ];
  return [...new Set(parts.filter(Boolean))].join(", ");
}

const clinicAddress = (doctor: Raw) => formatClinicAddress(doctor.clinicAddress) ||
  formatClinicAddress(doctor.address);

const fee = (value: unknown) => typeof value === "number" && Number.isFinite(value) ? value : null;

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
    if (!Array.isArray(data)) bad();
    return arr(data).map((a) => {
      const id = str(a._id);
      if (!id) bad();
      const doctor = obj(a.doctor);
      const specialty = str(doctor.specialization);
      const hospital = str(doctor.clinicName) || str(doctor.hospitalName);
      const mode = str(a.mode);
      return {
        id,
        doctorId: str(doctor._id) || str(a.doctorId) || str(a.doctor),
        doctorName: doctorName(obj(doctor.user)),
        specialty,
        hospital,
        designation: str(doctor.designation),
        qualifications: arr(doctor.qualifications).map((q) => str(q.degree)).filter(Boolean).join(", "),
        detail: clean(specialty, hospital),
        date: str(a.date).slice(0, 10),
        timeSlot: str(a.timeSlot),
        clinicAddress: formatClinicAddress(a.clinicAddress) || clinicAddress(doctor),
        testName: str(a.testName),
        meetingLink: a.provider === "mock-zoom" ? "" : zoomLink(a.meetingLink) ?? "",
        createdAt: time(a.createdAt),
        mode,
        fee: fee(a.consultationFee) ?? fee(doctor.consultationFee),
        durationMinutes: fee(a.durationMinutes),
        startsAt: a.testName === "AskDoc consultation" ? time(a.date) : appointmentStart(a.date, str(a.timeSlot)),
        status: str(a.status)
      };
    });
  },

  async bookingDoctors(): Promise<BookingDoctor[]> {
    const data = await api.get<unknown>("/doctors");
    if (!Array.isArray(data)) bad();
    return arr(data).map((doctor) => {
      const id = str(doctor._id);
      if (!id) bad();
      return {
        id,
        name: doctorName(obj(doctor.user)),
        specialty: str(doctor.specialization),
        hospital: str(doctor.clinicName) || str(doctor.hospitalName),
        fee: fee(doctor.consultationFee),
        modes: modes(doctor.consultationModes),
        qualifications: arr(doctor.qualifications).map((q) => str(q.degree)).filter(Boolean).join(", "),
        experienceYears: typeof doctor.experienceYears === "number" ? doctor.experienceYears : null,
        rating: typeof doctor.averageRating === "number" ? doctor.averageRating : 0,
        reviews: typeof doctor.totalReviews === "number" ? doctor.totalReviews : 0,
        clinicAddress: clinicAddress(doctor),
        designation: str(doctor.designation),
        bio: str(doctor.bio),
      };
    });
  },

  /** Real-time dates and slots of ONE doctor (their own schedule minus slots already booked). */
  async doctorAvailability(doctorId: string): Promise<DoctorAvailability> {
    const data = obj(await api.get<unknown>(`/doctors/${encodeURIComponent(doctorId)}/availability`));
    if (!Array.isArray(data.days)) bad();
    return {
      modes: modes(data.modes),
      pricingOptions: arr(data.pricingOptions).flatMap((item) => {
        const { durationMinutes } = item;
        const baseFee = fee(item.baseFee);
        const additionalFee = fee(item.additionalFee);
        const totalFee = fee(item.totalFee);
        if ((durationMinutes !== 5 && durationMinutes !== 10 && durationMinutes !== 15) ||
          baseFee === null || additionalFee === null || totalFee === null) return [];
        return [{ durationMinutes, baseFee, additionalFee, totalFee }];
      }),
      days: arr(data.days).map((d) => ({
        date: str(d.date), day: str(d.day), startTime: str(d.startTime), endTime: str(d.endTime),
        slots: strings(d.slots),
        bookedSlots: strings(d.bookedSlots),
      })).filter((d) => d.date && d.slots.length),
    };
  },

  async bookAppointment(input: { doctorId: string; date: string; timeSlot: string; mode: ConsultMode; durationMinutes: AppointmentDuration; expectedFee: number }) {
    const data = obj(await api.post<unknown>("/appointments", input));
    const appointment = obj(data.appointment);
    return str(appointment._id) || str(appointment.id) || str(data._id) || str(data.id);
  },

  async rekhaVisits(): Promise<DashRekhaVisit[]> {
    const data = obj(await api.get<unknown>("/rekha/bookings"));
    // Visits that have ended are not "coming up": service_ended / completed / closed are dropped here (Home shows only the rest).
    return arr(data.bookings).filter((b) => !["service_ended", "completed", "closed"].includes(str(b.visitStatus))).map((b) => {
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
    if (!Array.isArray(data)) bad();
    return arr(data).map((n) => {
      const id = str(n._id);
      if (!id) bad();
      return {
        id, message: str(n.message), type: str(n.type) || "System", relatedId: str(n.relatedId),
        isRead: n.isRead === true, createdAt: time(n.createdAt),
      };
    });
  },

  async markNotificationRead(id: string): Promise<void> {
    await api.put(`/notifications/${encodeURIComponent(id)}/read`);
  }
};
