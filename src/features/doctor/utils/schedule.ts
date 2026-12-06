import type { Appointment, DoctorPatient } from "@/features/doctor/services/doctorService";

/** Derived views over the doctor's real appointments. Everything here is computed on the device; nothing is invented. */

const DAY_MS = 86_400_000;
/** An accepted or scheduled visit still counts as "upcoming" for this long after its start. */
const GRACE_MS = 30 * 60_000;

const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

export const isToday = (a: Appointment, now = Date.now()) => a.startsAt !== null && startOfDay(a.startsAt) === startOfDay(now);
export const isOpen = (a: Appointment) => a.status === "Scheduled" || a.status === "Accepted";

export const byStart = (a: Appointment, b: Appointment) => (a.startsAt ?? Infinity) - (b.startsAt ?? Infinity);

export function upcoming(list: Appointment[], now = Date.now()) {
  return list.filter((a) => isOpen(a) && a.startsAt !== null && a.startsAt >= now - GRACE_MS).sort(byStart);
}

export function todaysQueue(list: Appointment[], now = Date.now()) {
  return list.filter((a) => isToday(a, now) && a.status !== "Cancelled" && a.status !== "Rejected").sort(byStart);
}

export function withinDays(list: Appointment[], days: number, now = Date.now()) {
  const end = now + days * DAY_MS;
  return upcoming(list, now).filter((a) => (a.startsAt ?? Infinity) <= end);
}

/** "in 24m", "in 2h 05m", "now", "tomorrow at 10:30 AM", "on 24 Oct at 10:30 AM". */
export function relativeStart(t: number | null, now = Date.now()): string {
  if (t === null) return "time not set";
  const mins = Math.round((t - now) / 60_000);
  if (mins <= 0) return "now";
  if (mins < 60) return `in ${mins}m`;
  if (mins < 12 * 60) return `in ${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
  const days = (startOfDay(t) - startOfDay(now)) / DAY_MS;
  if (days === 1) return `tomorrow at ${formatTime(t)}`;
  return `on ${new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} at ${formatTime(t)}`;
}

/** "2 days ago", "yesterday", "today". */
export function relativePast(t: number, now = Date.now()): string {
  const days = Math.round((startOfDay(now) - startOfDay(t)) / DAY_MS);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days} days ago`;
  return new Date(t).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export const formatTime = (t: number) => new Date(t).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
export const formatDay = (t: number) => new Date(t).toLocaleDateString("en-IN", { weekday: "long", day: "2-digit", month: "short", year: "numeric" });

export function ageFrom(dob: string, now = new Date()): number | undefined {
  const d = new Date(dob);
  if (!dob || Number.isNaN(d.getTime())) return undefined;
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age -= 1;
  return age >= 0 && age < 130 ? age : undefined;
}

/** "Male, 42y", "Female", "42y" or undefined. */
export function genderAge(p: DoctorPatient): string | undefined {
  const age = ageFrom(p.dateOfBirth);
  const gender = p.gender ? p.gender[0].toUpperCase() + p.gender.slice(1).toLowerCase() : "";
  return [gender, age !== undefined ? `${age}y` : ""].filter(Boolean).join(", ") || undefined;
}

export interface PatientActivity { last?: Appointment; next?: Appointment; awaitingRx?: Appointment; history: Appointment[] }

/** Per-patient view of the appointments: last completed visit, next open visit, the accepted visit to prescribe for, newest-first history. */
export function activityByPatient(list: Appointment[], now = Date.now()): Map<string, PatientActivity> {
  const map = new Map<string, PatientActivity>();
  for (const a of [...list].sort(byStart).reverse()) {
    if (!a.patientId) continue;
    const entry = map.get(a.patientId) ?? { history: [] };
    entry.history.push(a);
    if (!entry.last && a.status === "Completed") entry.last = a;
    if (!entry.awaitingRx && a.status === "Accepted") entry.awaitingRx = a;
    map.set(a.patientId, entry);
  }
  for (const entry of map.values()) entry.next = upcoming(entry.history, now)[0];
  return map;
}

export const patientRef = (p: DoctorPatient) => (p.oejaId ? `OEJA-${p.oejaId}` : `#${p.id.slice(-6).toUpperCase()}`);
