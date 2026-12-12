import { SECURITY } from "@/config/security";
import { HOURLY_TIMES, isRealDate, zoneNow, zoneOffsetFor } from "@/features/rekha/validation/schedule";
import type { RekhaBookingForm, RekhaCreateBody, RekhaServiceType } from "@/features/rekha/types/rekhaTypes";

/**
 * Mirrors the backend Joi schema for POST /rekha/bookings (validations/rekhaBooking.validation.js).
 * The schema calls .unknown(false), so buildBookingBody must never send a key that is not listed there.
 */
const OBJECT_ID = /^[a-f0-9]{24}$/i;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
export const ADDRESS_MAX = 300;
export const REPORT_NOTE_MAX = 500;
export const URL_MAX = 500;
export const NOTES_MAX = SECURITY.input.notesMax;
export const MIN_HOURS = 1;
export const MAX_HOURS = 24;

export const SERVICE_TYPES: readonly RekhaServiceType[] = ["hospital_visit", "report_pickup", "park_walk", "approved_addon"];
export const ADDON_TYPES: readonly RekhaServiceType[] = ["report_pickup", "park_walk", "approved_addon"];
export const STEP_TITLES = ["Service", "Patient", "Where & when", "Details", "Review"] as const;

export const isHourly = (f: Pick<RekhaBookingForm, "duration">) => f.duration === "hourly";
export const addonChoices = (serviceType: RekhaServiceType) => ADDON_TYPES.filter((a) => a !== serviceType);

export const bookingTimeZone = (f: RekhaBookingForm) => f.manualHospital ? "Asia/Kolkata" : f.hospital?.timeZone;

/** The date, start time and UTC offset the booking will be sent with. Instant bookings start now. */
export function scheduleOf(f: RekhaBookingForm): { date: string; time: string; offsetMinutes: number } | null {
  const zone = bookingTimeZone(f);
  if (isHourly(f) && f.bookingMode === "instant") {
    const now = zoneNow(zone);
    return { date: now.date, time: now.time, offsetMinutes: now.offsetMinutes };
  }
  if (!f.date || !f.time) return null;
  if (isHourly(f)) return { date: f.date, time: f.time, offsetMinutes: zoneOffsetFor(zone, f.date, f.time) };
  return f.offsetMinutes === null ? null : { date: f.date, time: f.time, offsetMinutes: f.offsetMinutes };
}

function validateService(f: RekhaBookingForm): string | null {
  if (!SERVICE_TYPES.includes(f.serviceType)) return "Choose a service.";
  if (f.bookingMode === "instant" && !isHourly(f)) return "Instant booking is available for hourly visits only.";
  return null;
}

function validatePatient(f: RekhaBookingForm): string | null {
  return OBJECT_ID.test(f.patientId) ? null : "Choose who the visit is for.";
}

function validateSchedule(f: RekhaBookingForm): string | null {
  const hospitalVisit = f.serviceType === "hospital_visit";
  if (hospitalVisit && !f.hospital && !f.manualHospital) return "Choose a hospital or enter its details manually.";
  if (f.manualHospital) {
    const { name, address: { line1, city, state, pinCode } } = f.manualHospital;
    if (f.hospital || !isHourly(f) || (!hospitalVisit && f.serviceType !== "report_pickup")) return "Choose one hospital for an hourly booking.";
    if (![name, line1, city, state, pinCode].every((value) => value.trim())) return "Enter the hospital name and complete address.";
  }
  if (f.hospital && !OBJECT_ID.test(f.hospital.id)) return "Choose a hospital.";
  if (f.duration !== "hourly" && f.duration !== "half_day" && f.duration !== "full_day") return "Choose how long you need Rekha.";
  if (!isHourly(f)) {
    if (!hospitalVisit) return "This service is booked by the hour.";
    if (!f.department) return "Choose a department.";
    if (f.department.length > 100) return "Department name is too long.";
    if (!f.hospital?.durations.some((d) => d.code === f.duration)) return "This hospital does not offer that visit length.";
  } else {
    if (!Number.isFinite(f.expectedHours) || f.expectedHours < MIN_HOURS || f.expectedHours > MAX_HOURS) return `Choose between ${MIN_HOURS} and ${MAX_HOURS} hours.`;
    if (f.department.length > 100) return "Department name is too long.";
  }
  if (f.bookingMode === "instant") return null;
  if (!f.date || !isRealDate(f.date)) return "Choose a date.";
  if (!f.time || !TIME.test(f.time)) return isHourly(f) ? "Choose a start time." : "Choose an arrival time.";
  const zone = bookingTimeZone(f);
  const now = zoneNow(zone);
  if (f.date < now.date) return "Choose today or a later date.";
  if (isHourly(f) && !HOURLY_TIMES.includes(f.time)) return "Choose a start time from the list.";
  if (f.date === now.date && f.time <= now.time) return "That time has already passed. Choose a later time.";
  if (!isHourly(f) && f.offsetMinutes === null) return "Choose an arrival time.";
  return null;
}

function validateDetails(f: RekhaBookingForm): string | null {
  const pickup = f.pickupAddress.trim();
  if (pickup.length < 6) return "Enter the address where Rekha should meet the patient.";
  if (pickup.length > ADDRESS_MAX) return "The pick-up address is too long.";
  if (!f.dropSame && f.dropAddress.trim().length > ADDRESS_MAX) return "The drop address is too long.";
  if (!f.dropSame && f.dropAddress.trim().length < 6) return "Enter the drop address, or choose the same address.";
  if (f.notes.length > NOTES_MAX) return "Notes are too long. Please shorten them.";
  if (f.helper && !OBJECT_ID.test(f.helper.id)) return "Choose a different Rekha worker.";
  if (f.serviceType === "report_pickup") {
    if (!f.reportAuthUrl && !f.reportNote.trim()) return "Report collection needs a signed authorisation: upload it or write a note.";
    if (f.reportNote.length > REPORT_NOTE_MAX) return "The authorisation note is too long.";
    if (f.reportAuthUrl.length > URL_MAX || f.reportIdUrl.length > URL_MAX) return "An uploaded document link is too long. Upload it again.";
  }
  return null;
}

const validators = [validateService, validatePatient, validateSchedule, validateDetails] as const;

/** Message for the first problem in step `step` (0 service, 1 patient, 2 where & when, 3 details), or null. */
export function validateStep(step: number, f: RekhaBookingForm): string | null {
  return validators[step]?.(f) ?? null;
}

/** First step that has a problem, with its message, or null when the whole form is valid. */
export function validateAll(f: RekhaBookingForm): { step: number; message: string } | null {
  for (let step = 0; step < validators.length; step += 1) {
    const message = validators[step](f);
    if (message) return { step, message };
  }
  return null;
}

/** The exact JSON the backend accepts. Call only after validateAll returns null. */
export function buildBookingBody(f: RekhaBookingForm): RekhaCreateBody {
  const schedule = scheduleOf(f);
  if (!schedule || f.duration === "") throw new Error("Booking is incomplete.");
  const hourly = isHourly(f);
  const pickup = f.pickupAddress.trim();
  const drop = f.dropSame ? pickup : f.dropAddress.trim();
  const body: RekhaCreateBody = {
    patientId: f.patientId,
    date: schedule.date,
    slotStart: schedule.time,
    offsetMinutes: schedule.offsetMinutes,
    duration: f.duration,
    serviceType: f.serviceType,
    bookingMode: hourly ? f.bookingMode : "scheduled",
    pickupAddress: { text: pickup },
    dropAddress: { text: drop }
  };
  if (f.manualHospital) {
    const { name, address } = f.manualHospital;
    body.manualHospital = {
      name: name.trim(),
      address: { line1: address.line1.trim(), city: address.city.trim(), state: address.state.trim(), pinCode: address.pinCode.trim() },
    };
  } else if (f.hospital) body.hospitalId = f.hospital.id;
  if (f.department) body.department = f.department;
  if (hourly) body.expectedHours = f.expectedHours; // its presence is what selects the hourly flow
  if (f.helper) body.selectedHelperId = f.helper.id;
  if (f.travelMode) body.preferredTravelMode = f.travelMode;
  if (hourly && f.addons.length > 0) body.addons = [...new Set(f.addons.filter((a) => a !== f.serviceType))];
  if (f.serviceType === "report_pickup") {
    body.reportAuthorization = { signedAuthNote: f.reportNote.trim(), signedAuthUrl: f.reportAuthUrl, idDocUrl: f.reportIdUrl };
  }
  if (f.notes.trim()) body.notes = f.notes.trim();
  return body;
}
