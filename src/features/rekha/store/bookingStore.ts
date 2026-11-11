import { create } from "zustand";
import type { VisitDuration } from "@/features/rekha/types/rekhaTypes";
import { SECURITY } from "@/config/security";
import { sanitizeInput } from "@/security/sanitize";
import { onSessionReset } from "@/store/sessionReset";

export const DURATION_FEE: Record<VisitDuration, number> = { "half-day": 149, "full-day": 249 };
export const COUPON_CODE = "FIRSTREKHA";
export const COUPON_OFF = 150;
export const GST_RATE = 0.18;

interface BookingData {
  memberId: string;
  hospital: string;
  hospitalDetail: string;
  date: string; // e.g. "21"
  dateLabel: string; // e.g. "Wed 21 Oct"
  time: string;
  duration: VisitDuration;
  notes: string;
  couponApplied: boolean;
  payMethod: "upi" | "card";
}

interface BookingState extends BookingData {
  set: (patch: Partial<BookingData>) => void;
}

const initialData: BookingData = {
  memberId: "ramesh",
  hospital: "AIIMS, Ansari Nagar",
  hospitalDetail: "Cardiology OPD · Gate 2",
  date: "21",
  dateLabel: "Wed 21 Oct",
  time: "8:00 AM",
  duration: "full-day",
  notes: "",
  couponApplied: true,
  payMethod: "upi"
};

export const useBookingStore = create<BookingState>((set) => ({
  ...initialData,
  set: (patch) =>
    set({
      ...patch,
      // Free text is cleaned and length-limited here, so every screen that edits it is covered.
      ...(patch.notes !== undefined ? { notes: sanitizeInput(patch.notes, SECURITY.input.notesMax, { multiline: true }) } : null)
    })
}));

onSessionReset(() => useBookingStore.setState(initialData));

/** Display estimate only. The backend must calculate and charge the real amount. */
export function priceBreakdown(duration: VisitDuration, couponApplied: boolean) {
  const fee = DURATION_FEE[duration];
  const offer = couponApplied ? Math.min(COUPON_OFF, fee) : 0;
  const gst = Math.round((fee - offer) * GST_RATE);
  return { fee, offer, gst, total: fee - offer + gst };
}
