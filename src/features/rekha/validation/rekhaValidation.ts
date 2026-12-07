import { SECURITY } from "@/config/security";
import type { RekhaBookingDraft } from "@/features/rekha/types/rekhaTypes";

const OBJECT_ID = /^[a-f0-9]{24}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DURATIONS = ["half_day", "full_day"];

/** Returns a message for the first problem found, or null when the booking draft is valid. */
export function validateBooking(draft: Partial<RekhaBookingDraft>): string | null {
  if (!draft.patientId || !OBJECT_ID.test(draft.patientId)) return "Choose who the visit is for.";
  if (!draft.hospitalId || !OBJECT_ID.test(draft.hospitalId)) return "Choose a hospital.";
  if (!draft.department) return "Choose a department.";
  if (!draft.duration || !DURATIONS.includes(draft.duration)) return "Choose how long you need Rekha.";
  if (!draft.date || !DATE.test(draft.date)) return "Choose a date.";
  if (!draft.slotStart || !TIME.test(draft.slotStart)) return "Choose an arrival time.";
  if (!draft.pickupAddress || draft.pickupAddress.trim().length < 6) return "Enter the home address where Rekha should pick you up.";
  if (draft.notes && draft.notes.length > SECURITY.input.notesMax) return "Notes are too long. Please shorten them.";
  return null;
}
