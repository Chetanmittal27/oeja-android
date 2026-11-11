export type VisitDuration = "half-day" | "full-day";
export interface RekhaBookingDraft {
  memberId: string;
  hospital: string;
  date: string;
  arrivalTime: string;
  duration: VisitDuration;
  notes?: string;
}
