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
  /** IANA zone of the hospital (slot times are local to it). */
  timeZone: string;
}
export interface RekhaManualHospital {
  name: string;
  address: { line1: string; city: string; state: string; pinCode: string };
}

export interface RekhaSlot { start: string; end: string; offsetMinutes: number; offsetLabel: string; remaining: number }
export interface BookablePatient { id: string; name: string; age: number | null }
/** Amounts in paise, from GET /rekha/pricing. null = the backend did not return a price. */
export interface RekhaHourlyPricing {
  upToThreeDayPaise: number | null;
  upToThreeNightPaise: number | null;
  overThreeDayPaise: number | null;
  overThreeNightPaise: number | null;
  thresholdHours: number | null;
  nightStartHour: number | null;
  nightEndHour: number | null;
  tripProtectionPaise: number | null;
  addonPaise: Record<string, number>;
}
export interface RekhaPricing { halfPaise: number | null; fullPaise: number | null; hourly: RekhaHourlyPricing }

/** POST /rekha/pricing/estimate. Only the hourly flow has an estimate. */
export interface RekhaEstimate {
  expectedHours: number;
  upfrontHours: number;
  upfrontServiceFeePaise: number;
  estimatedServiceFeePaise: number;
  addons: { code: string; label: string; amountPaise: number }[];
  addonsPaise: number;
  tripProtectionFeePaise: number;
  /** What is charged now. */
  upfrontTotalPaise: number;
  /** Estimate for the whole booked time; the final bill depends on the actual time. */
  estimatedFullTotalPaise: number;
}

export interface RekhaHelper { name: string; photoUrl: string; rating: number; ratingCount: number; trips: number; languages: string[]; policeVerified: boolean }
export interface RekhaBooking {
  id: string;
  patientId: string;
  hospitalId: string;
  hospitalName: string;
  hospitalAddress: string;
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
  durationMinutes: number | null;
  notes: string;
  pickupText: string;
  dropText: string;
  preferredTravelMode: string;
  addons: { code: string; label: string; amountPaise: number }[];
  estimatedFullPaise: number | null;
  assignmentState: string;
  selectedHelperName: string;
  createdAt: number | null;
}
export interface RekhaTimelineStep { key: string; at: number | null; note: string }
export interface RekhaFinalBill { totalPaise: number; upfrontPaidPaise: number; balanceDuePaise: number; refundDuePaise: number; actualMinutes: number }
export interface RekhaTimeline { visitStatus: string; steps: RekhaTimelineStep[]; finalBill: RekhaFinalBill | null; rated: boolean; hasActiveEmergency: boolean }
export interface RekhaPaymentRow { state: string; captureState: string; amountPaise: number; capturedAmountPaise: number; refundedAmountPaise: number }
export interface RekhaPaymentState { bookingStatus: string; payments: RekhaPaymentRow[] }

export type DurationChoice = VisitDuration | "hourly";
export type RekhaServiceType = "hospital_visit" | "report_pickup" | "park_walk" | "approved_addon";
export type BookingMode = "scheduled" | "instant";
export type TravelMode = "" | "cab" | "auto" | "ambulance" | "own_vehicle";

export interface RekhaWorker {
  id: string;
  name: string;
  locality?: string;
  ratingAvg?: number;
  ratingCount: number;
  completedTrips: number;
  city: string;
  languages: string[];
  isOnline: boolean;
  policeVerified: boolean;
  backgroundChecked: boolean;
  trainingCompleted: boolean;
}

/** Everything the patient chooses while booking. Prices and availability always come from the backend. */
export interface RekhaBookingForm {
  serviceType: RekhaServiceType;
  bookingMode: BookingMode;
  patientId: string;
  hospital: RekhaHospital | null;
  manualHospital: RekhaManualHospital | null;
  department: string;
  duration: DurationChoice | "";
  expectedHours: number;
  date: string; // YYYY-MM-DD, "" until chosen
  time: string; // HH:MM, "" until chosen
  offsetMinutes: number | null; // only set for package slots (from the backend)
  pickupAddress: string;
  dropSame: boolean;
  dropAddress: string;
  travelMode: TravelMode;
  notes: string;
  helper: { id: string; name: string } | null;
  addons: RekhaServiceType[];
  reportNote: string;
  reportAuthUrl: string;
  reportAuthName: string;
  reportIdUrl: string;
  reportIdName: string;
}

/** Body of POST /rekha/bookings. The backend rejects unknown keys, so this lists exactly what the Joi schema allows. */
export interface RekhaCreateBody {
  patientId: string;
  hospitalId?: string;
  manualHospital?: RekhaManualHospital;
  department?: string;
  date: string;
  slotStart: string;
  offsetMinutes: number;
  duration: DurationChoice;
  expectedHours?: number;
  serviceType: RekhaServiceType;
  bookingMode: BookingMode;
  selectedHelperId?: string;
  pickupAddress: { text: string };
  dropAddress: { text: string };
  preferredTravelMode?: Exclude<TravelMode, "">;
  addons?: RekhaServiceType[];
  reportAuthorization?: { signedAuthNote: string; signedAuthUrl: string; idDocUrl: string };
  notes?: string;
}

export interface RekhaPaymentOrder {
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
  /** True when the backend returned the order created earlier for this booking (HTTP 200). */
  reused: boolean;
}
export interface RazorpayCallback { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }
