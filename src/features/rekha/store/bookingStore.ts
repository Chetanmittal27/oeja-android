import { create } from "zustand";
import type { RekhaHospital, VisitDuration } from "@/features/rekha/types/rekhaTypes";
import { SECURITY } from "@/config/security";
import { sanitizeInput } from "@/security/sanitize";
import { onSessionReset } from "@/store/sessionReset";

/** The booking being built. Holds only the patient's choices; prices and availability always come from the backend. */
interface BookingData {
  patientId: string;
  hospital: RekhaHospital | null;
  department: string;
  date: string; // YYYY-MM-DD, "" until chosen
  time: string; // slot start HH:MM, "" until chosen
  offsetMinutes: number | null;
  duration: VisitDuration | "";
  notes: string;
}

interface BookingState extends BookingData {
  set: (patch: Partial<BookingData>) => void;
}

const initialData: BookingData = {
  patientId: "",
  hospital: null,
  department: "",
  date: "",
  time: "",
  offsetMinutes: null,
  duration: "",
  notes: ""
};

export const useBookingStore = create<BookingState>((set) => ({
  ...initialData,
  set: (patch) =>
    set({
      ...patch,
      // A different hospital, department, date or length makes the chosen slot invalid.
      ...("hospital" in patch || "department" in patch || "date" in patch || "duration" in patch ? { time: "", offsetMinutes: null, ...patch } : null),
      // Free text is cleaned and length-limited here, so every screen that edits it is covered.
      ...(patch.notes !== undefined ? { notes: sanitizeInput(patch.notes, SECURITY.input.notesMax, { multiline: true }) } : null)
    })
}));

onSessionReset(() => useBookingStore.setState(initialData));
