import { zoomLink } from "@/features/care/services/zoomLink";
import { api } from "@/services/api/apiClient";
import { ApiError } from "@/services/api/apiError";

/**
 * Doctor API, verified in the web backend (all `protect`; role checks noted):
 *   GET /appointments/doctor-schedule        Doctor. Appointments with patient (+ user) populated
 *   PUT /appointments/:id/status             Doctor. { status: Accepted | Completed | Cancelled | Rejected }
 *   GET /doctors/my-patients                 Doctor. Unique patients from the appointments (full Patient + user)
 *   GET /doctors/profile                     Doctor. Doctor document (user populated), incl. isOnline
 *   PUT /doctors/profile                     Doctor. { specialization, consultationFee, hospital, designation, bio } (empty values are ignored)
 *   PUT /doctors/online-status               Doctor. { isOnline }
 *   GET|PUT /doctors/schedule                Doctor. { slotDuration, availability[{day,isAvailable,startTime,endTime}] }
 *   POST /medical-records/request-access     Doctor. { patientId } -> patient is notified (needs a Scheduled/Accepted/Completed appointment)
 *   POST /prescriptions                      Doctor. { appointmentId, diagnosis, medicines[], advice?, followUpDate?, consultNotes? } -> appointment Completed
 *   GET /notifications, PUT /notifications/:id/read   any signed-in user (own notifications only)
 * Responses are checked at runtime and reduced to what the screens show. Never log them: they hold personal and health data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

export type AppointmentStatus = "Scheduled" | "Accepted" | "Completed" | "Cancelled" | "Rejected";
const STATUSES: AppointmentStatus[] = ["Scheduled", "Accepted", "Completed", "Cancelled", "Rejected"];

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  date: string;
  timeSlot: string;
  durationMinutes?: number;
  /** Local start time from the date and the HH:MM slot (as the server computes it); null if unknown. */
  startsAt: number | null;
  status: AppointmentStatus;
  reason: string;
  online: boolean;
  videoReady: boolean;
}

export interface DoctorPatient {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: string;
  oejaId: string;
  dateOfBirth: string;
  bloodGroup: string;
  medicalHistory: string;
  allergies: string[];
  healthNotes: string;
}

export interface DayAvailability { day: string; isAvailable: boolean; startTime: string; endTime: string }
export interface DoctorSchedule { slotDuration: number; availability: DayAvailability[] }

export interface DoctorProfile extends ProfileInput {
  name: string; email: string; isOnline: boolean;
  registrationNumber: string; experienceYears?: number; averageRating?: number; totalReviews?: number; isVerified: boolean;
}
export interface ProfileInput { designation: string; hospital: string; specialization: string; consultationFee: string; appointmentExtra5Fee: string; appointmentExtra10Fee: string; bio: string }

export interface Medicine { name: string; dosage: string; frequency: string; duration: string; instructions: string }
export interface PrescriptionInput { appointmentId: string; diagnosis: string; medicines: Medicine[]; advice: string; followUpDate: string; consultNotes: string }

export interface DoctorNotification { id: string; message: string; type: string; isRead: boolean; createdAt: string }

function bad(): never {
  throw new ApiError("unknown", "We received an unexpected response from the server. Please try again.");
}
function list(data: unknown): Raw[] {
  if (!Array.isArray(data)) bad();
  return data.map(obj);
}
const fullName = (u: Raw) => [str(u.firstName), str(u.lastName)].filter(Boolean).join(" ");
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isValidTime = (t: string) => TIME.test(t);
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function startOf(date: string, slot: string): number | null {
  if (!TIME.test(slot)) return null;
  const time = Date.parse(`${date.slice(0, 10)}T${slot}:00+05:30`);
  return Number.isNaN(time) ? null : time;
}

export const doctorService = {
  async appointments(): Promise<Appointment[]> {
    const data = await api.get<unknown>("/appointments/doctor-schedule");
    return list(data).map((a) => {
      const id = str(a._id);
      if (!id) bad();
      const patient = obj(a.patient);
      const status = str(a.status) as AppointmentStatus;
      const date = str(a.date);
      const timeSlot = str(a.timeSlot);
      return {
        id,
        patientId: str(patient._id) || (typeof a.patient === "string" ? a.patient : ""),
        patientName: fullName(obj(patient.user)) || "Patient",
        date,
        timeSlot,
        durationMinutes: num(a.durationMinutes),
        startsAt: a.testName === "AskDoc consultation" ? Date.parse(date) || null : startOf(date, timeSlot),
        status: STATUSES.includes(status) ? status : "Scheduled",
        reason: str(a.symptoms) || str(a.testName),
        online: a.mode === "Online",
        videoReady: a.videoReady === true
      };
    });
  },

  async setAppointmentStatus(id: string, status: "Accepted" | "Completed" | "Rejected" | "Cancelled"): Promise<void> {
    await api.put(`/appointments/${encodeURIComponent(id)}/status`, { status });
  },

  async zoomHostLink(id: string): Promise<string> {
    const result = obj(await api.get<unknown>(`/appointments/${encodeURIComponent(id)}/zoom-host-link`));
    const url = zoomLink(result.url);
    if (!url) return bad();
    return url;
  },

  async patients(): Promise<DoctorPatient[]> {
    const data = await api.get<unknown>("/doctors/my-patients");
    return list(data).map((p) => {
      const id = str(p._id);
      if (!id) bad();
      const u = obj(p.user);
      return {
        id,
        name: fullName(u) || "Patient",
        email: str(u.email),
        phone: str(u.phone),
        gender: str(u.gender),
        oejaId: str(p.oejaId),
        dateOfBirth: str(p.dateOfBirth),
        bloodGroup: str(p.bloodGroup),
        medicalHistory: str(p.medicalHistory),
        allergies: Array.isArray(p.allergies) ? p.allergies.map(str).filter(Boolean) : [],
        healthNotes: str(p.healthNotes)
      };
    });
  },

  async profile(): Promise<DoctorProfile> {
    const data = await api.get<unknown>("/doctors/profile");
    const d = obj(data);
    const u = obj(d.user);
    return {
      name: fullName(u), email: str(u.email), isOnline: d.isOnline === true,
      designation: str(d.designation), hospital: str(d.hospital) || str(d.clinicName),
      specialization: str(d.specialization), consultationFee: str(d.consultationFee), bio: str(d.bio),
      appointmentExtra5Fee: str(d.appointmentExtra5Fee), appointmentExtra10Fee: str(d.appointmentExtra10Fee),
      registrationNumber: str(d.medicalRegistrationNumber), experienceYears: num(d.experienceYears),
      averageRating: num(d.averageRating), totalReviews: num(d.totalReviews), isVerified: d.isVerified === true
    };
  },

  async saveProfile(input: ProfileInput): Promise<void> {
    await api.put("/doctors/profile", {
      specialization: input.specialization.trim(),
      consultationFee: input.consultationFee.trim(),
      appointmentExtra5Fee: input.appointmentExtra5Fee.trim(),
      appointmentExtra10Fee: input.appointmentExtra10Fee.trim(),
      hospital: input.hospital.trim(),
      designation: input.designation.trim(),
      bio: input.bio.trim()
    });
  },

  async setOnline(isOnline: boolean): Promise<boolean> {
    const data = await api.put<unknown>("/doctors/online-status", { isOnline });
    const v = obj(data).isOnline;
    if (typeof v !== "boolean") bad();
    return v;
  },

  async schedule(): Promise<DoctorSchedule> {
    const data = await api.get<unknown>("/doctors/schedule");
    const d = obj(data);
    const rows = Array.isArray(d.availability) ? d.availability.map(obj) : [];
    const byDay = new Map(rows.map((r) => [str(r.day), r]));
    const duration = typeof d.slotDuration === "number" ? d.slotDuration : 30;
    return {
      slotDuration: duration,
      availability: DAYS.map((day) => {
        const r = byDay.get(day) ?? {};
        return { day, isAvailable: r.isAvailable === true, startTime: str(r.startTime) || "09:00", endTime: str(r.endTime) || "17:00" };
      })
    };
  },

  async saveSchedule(s: DoctorSchedule): Promise<void> {
    await api.put("/doctors/schedule", { slotDuration: s.slotDuration, availability: s.availability });
  },

  async requestRecordAccess(patientId: string): Promise<void> {
    await api.post("/medical-records/request-access", { patientId });
  },

  async createPrescription(input: PrescriptionInput): Promise<void> {
    await api.post("/prescriptions", {
      appointmentId: input.appointmentId,
      diagnosis: input.diagnosis.trim(),
      medicines: input.medicines.map((m) => ({
        name: m.name.trim(), dosage: m.dosage.trim(), frequency: m.frequency.trim(), duration: m.duration.trim(),
        ...(m.instructions.trim() ? { instructions: m.instructions.trim() } : {})
      })),
      ...(input.advice.trim() ? { advice: input.advice.trim() } : {}),
      ...(input.followUpDate ? { followUpDate: input.followUpDate } : {}),
      ...(input.consultNotes.trim() ? { consultNotes: input.consultNotes.trim() } : {})
    });
  },

  async notifications(): Promise<DoctorNotification[]> {
    const data = await api.get<unknown>("/notifications");
    return list(data).flatMap((n) => {
      const id = str(n._id);
      return id ? [{ id, message: str(n.message), type: str(n.type), isRead: n.isRead === true, createdAt: str(n.createdAt) }] : [];
    });
  },

  async markNotificationRead(id: string): Promise<void> {
    await api.put(`/notifications/${encodeURIComponent(id)}/read`, {});
  }
};
