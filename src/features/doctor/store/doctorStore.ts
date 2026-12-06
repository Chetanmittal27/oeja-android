import { create } from "zustand";
import { onSessionReset } from "@/store/sessionReset";
import type { Appointment, AppointmentStatus, DoctorPatient, DoctorProfile } from "@/features/doctor/services/doctorService";

/** Data the doctor tabs share (dashboard, schedule, patients, stats, profile). Cleared on sign-out. */
interface DoctorState {
  appointments: Appointment[];
  patients: DoctorPatient[];
  profile: DoctorProfile | null;
  unread: number;
  setAll: (data: { appointments: Appointment[]; patients: DoctorPatient[]; profile: DoctorProfile; unread: number }) => void;
  setAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  setProfile: (patch: Partial<DoctorProfile>) => void;
  setUnread: (unread: number) => void;
}

const empty = { appointments: [], patients: [], profile: null, unread: 0 };

export const useDoctorStore = create<DoctorState>((set) => ({
  ...empty,
  setAll: (data) => set(data),
  setAppointmentStatus: (id, status) => set((s) => ({ appointments: s.appointments.map((a) => (a.id === id ? { ...a, status } : a)) })),
  setProfile: (patch) => set((s) => (s.profile ? { profile: { ...s.profile, ...patch } } : {})),
  setUnread: (unread) => set({ unread })
}));

onSessionReset(() => useDoctorStore.setState(empty));
