import type { RekhaChatMode } from "./rekhaChatTypes";

/** Visit lengths the hospital offers (backend codes). */
export type VisitDuration = "half_day" | "full_day";

export interface RekhaDurationOption { code: VisitDuration; label: string; minutes: number }
export interface RekhaHospital {
  id: string;
  name: string;
  address: string;
  city: string;
  pinCode: string;
  /** Street, area, city, state and PIN on one line. */
  fullAddress: string;
  departments: string[];
  gates: string[];
  durations: RekhaDurationOption[];
}
export interface RekhaSlot { start: string; end: string; offsetMinutes: number; offsetLabel: string; remaining: number }
export interface BookablePatient { id: string; name: string; age: number | null }
/** Amounts in paise, from GET /rekha/pricing. null = the backend did not return a price. */
export interface RekhaPricing { halfPaise: number | null; fullPaise: number | null }

export interface RekhaHelper { name: string; photoUrl: string; rating: number; ratingCount: number; trips: number; languages: string[]; policeVerified: boolean }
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
  bookingMode: string;
  serviceType: string;
  expectedHours: number | null;
  helperId: string;
  travel: { mode: string; vehicleNumber: string } | null;
  visitStatus: string;
  chatMode: RekhaChatMode;
  chatUnreadCount: number;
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
  pickupAddress: string;
  dropAddress: string;
  preferredTravelMode: "" | "cab" | "auto" | "ambulance" | "own_vehicle";
}

export type RekhaServiceType = "hospital_visit" | "report_pickup" | "park_walk";
export interface RekhaHourlyQuote {
  date: string;
  slotStart: string;
  offsetMinutes: number;
  expectedHours: number;
  serviceType: RekhaServiceType;
}
export type RekhaHourlyBooking = RekhaHourlyQuote & {
  patientId: string;
  hospitalId?: string;
  department?: string;
  bookingMode: "scheduled" | "instant";
  selectedHelperId?: string;
  pickupAddress?: { text: string };
  dropAddress?: { text: string };
  preferredTravelMode: "" | "cab" | "auto" | "ambulance" | "own_vehicle";
  reportAuthorization?: { signedAuthNote: string; signedAuthUrl: string; idDocUrl: string };
  notes: string;
};
export interface RekhaWorker { id: string; name: string; locality?: string; ratingAvg?: number }
