import { SECURITY } from "@/config/security";
import { stripUnsafeChars } from "@/security/sanitize";
import type { RekhaBookingDraft } from "@/features/rekha/types/rekhaTypes";

const ID = /^[a-z0-9_-]{1,40}$/i;
const DAY = /^(0?[1-9]|[12]\d|3[01])$/;
const TIME = /^(0?[1-9]|1[0-2]):[0-5]\d (AM|PM)$/;
const DURATIONS = ["half-day", "full-day"];

/** Returns a message for the first problem found, or null when the booking draft is valid. */
export function validateBooking(draft: Partial<RekhaBookingDraft>): string | null {
  if (!draft.memberId || !ID.test(draft.memberId)) return "Choose who the visit is for.";
  if (!draft.hospital) return "Choose a hospital.";
  if (draft.hospital.length > 80 || stripUnsafeChars(draft.hospital) !== draft.hospital) return "Choose a hospital from the list.";
  if (!draft.date || !DAY.test(draft.date)) return "Choose a date.";
  if (!draft.arrivalTime || !TIME.test(draft.arrivalTime)) return "Choose an arrival time.";
  if (draft.duration && !DURATIONS.includes(draft.duration)) return "Choose how long you need Rekha.";
  if (draft.notes && draft.notes.length > SECURITY.input.notesMax) return "Notes are too long. Please shorten them.";
  return null;
}
