import type { RekhaBookingDraft } from "@/features/rekha/types/rekhaTypes";

export const demoRekhaBooking = {
  bookingId: "RK-20931",
  helperName: "Pooja Kumari",
  rating: 4.8,
  visits: 212,
  languages: "Hindi, English",
  hospital: "AIIMS, Ansari Nagar",
  gate: "Gate 2",
  status: "Waiting for doctor",
  code: "4719"
};

export interface DaySlot { day: string; date: string; dateLabel: string; slots: number }
export const demoDays: DaySlot[] = [
  { day: "TUE", date: "20", dateLabel: "Tue 20 Oct", slots: 0 },
  { day: "WED", date: "21", dateLabel: "Wed 21 Oct", slots: 6 },
  { day: "THU", date: "22", dateLabel: "Thu 22 Oct", slots: 9 },
  { day: "FRI", date: "23", dateLabel: "Fri 23 Oct", slots: 9 },
  { day: "SAT", date: "24", dateLabel: "Sat 24 Oct", slots: 4 },
  { day: "MON", date: "26", dateLabel: "Mon 26 Oct", slots: 9 }
];

export const demoTimes = [
  { time: "7:30 AM", available: false },
  { time: "8:00 AM", available: true },
  { time: "8:30 AM", available: true },
  { time: "9:00 AM", available: true },
  { time: "9:30 AM", available: false },
  { time: "10:00 AM", available: true }
];

export interface Hospital {
  id: string; name: string; kind: "Government" | "Private"; km: number; opd?: string;
  rekha: "available" | "soon" | "none"; rekhaNote?: string; er: boolean; abha: boolean;
}
export const demoHospitals: Hospital[] = [
  { id: "h1", name: "AIIMS, Ansari Nagar", kind: "Government", km: 3.4, opd: "OPD 8 AM–1 PM", rekha: "available", er: true, abha: false },
  { id: "h2", name: "Safdarjung Hospital", kind: "Government", km: 2.1, opd: "OPD 8 AM–1 PM", rekha: "available", er: true, abha: false },
  { id: "h3", name: "Max Super Speciality, Saket", kind: "Private", km: 5.8, rekha: "soon", rekhaNote: "Rekha from Dec", er: false, abha: true },
  { id: "h4", name: "Fortis, Vasant Kunj", kind: "Private", km: 7.2, rekha: "none", er: true, abha: false }
];

export async function createDemoBooking(draft: RekhaBookingDraft) {
  // Replace with a backend request. No real booking is created in demo mode.
  return { ...demoRekhaBooking, draft, demo: true };
}
