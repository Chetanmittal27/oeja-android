/** Visit lengths the hospital offers (backend codes). */
export type VisitDuration = "half_day" | "full_day";

export interface RekhaDurationOption { code: VisitDuration; label: string; minutes: number }
export interface RekhaHospital {
  id: string;
  name: string;
  address: string;
  city: string;
  departments: string[];
  gates: string[];
  durations: RekhaDurationOption[];
}
export interface RekhaSlot { start: string; end: string; offsetMinutes: number; offsetLabel: string; remaining: number }
export interface BookablePatient { id: string; name: string; age: number | null }
/** Amounts in paise, from GET /rekha/pricing. null = the backend did not return a price. */
export interface RekhaPricing { halfPaise: number | null; fullPaise: number | null }

export interface RekhaHelper { name: string; rating: number; ratingCount: number; trips: number; languages: string[]; policeVerified: boolean }
export interface RekhaBooking {
  id: string;
  hospitalName: string;
  gates: string[];
  department: string;
  date: string;
  slotStart: string;
  offsetMinutes: number;
  durationCode: string;
  status: string;
  visitStatus: string;
  startsAt: number | null;
  expiresAt: number | null;
  totalPaise: number | null;
  components: { label: string; amountPaise: number }[];
  helper: RekhaHelper | null;
}
export interface RekhaTimelineStep { key: string; at: number | null; note: string }
export interface RekhaFinalBill { totalPaise: number; upfrontPaidPaise: number; balanceDuePaise: number; refundDuePaise: number; actualMinutes: number }
export interface RekhaTimeline { visitStatus: string; steps: RekhaTimelineStep[]; finalBill: RekhaFinalBill | null; rated: boolean; hasActiveEmergency: boolean }
export interface RekhaPaymentState { bookingStatus: string; payments: { state: string; amountPaise: number; capturedAmountPaise: number }[] }

export interface RekhaBookingDraft {
  patientId: string;
  hospitalId: string;
  department: string;
  date: string; // YYYY-MM-DD
  slotStart: string; // HH:MM
  offsetMinutes: number | null;
  duration: VisitDuration;
  notes?: string;
}
