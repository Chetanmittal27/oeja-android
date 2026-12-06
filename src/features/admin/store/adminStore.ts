import { create } from "zustand";
import { onSessionReset } from "@/store/sessionReset";
import type { DoctorRecord, PendingPartner } from "@/features/admin/services/adminService";

/** Lists the admin screens share, so a detail screen can open from a list without another request. Cleared on sign-out. */
interface AdminState {
  partners: PendingPartner[];
  doctors: DoctorRecord[];
  setPartners: (partners: PendingPartner[]) => void;
  setDoctors: (doctors: DoctorRecord[]) => void;
  removePartner: (id: string) => void;
  removeDoctor: (id: string) => void;
}

const empty = { partners: [], doctors: [] };

export const useAdminStore = create<AdminState>((set) => ({
  ...empty,
  setPartners: (partners) => set({ partners }),
  setDoctors: (doctors) => set({ doctors }),
  removePartner: (id) => set((s) => ({ partners: s.partners.filter((p) => p.id !== id) })),
  removeDoctor: (id) => set((s) => ({ doctors: s.doctors.filter((d) => d.id !== id) }))
}));

onSessionReset(() => useAdminStore.setState(empty));
