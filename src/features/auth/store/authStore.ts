import { create } from "zustand";
import type { OejaUser } from "@/types/user";
import { env } from "@/config/env";
import { maskPhone } from "@/security/privacy";
import { resetSessionData } from "@/store/sessionReset";

interface AuthState {
  isAuthenticated: boolean;
  user: OejaUser | null;
  signInDemo: (phone: string) => void;
  signOut: () => void;
}

const demoUser = (phone: string): OejaUser => ({
  id: "demo-user-001",
  name: "Sunita Sharma",
  // Data minimisation: the full number is never kept in app state.
  phone: maskPhone(phone),
  language: "en",
  isDemoUser: true
});

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: env.skipLogin,
  user: env.skipLogin ? demoUser("9811000047") : null,
  signInDemo: (phone) => {
    // Defence in depth: a production build can never be signed in with the demo flow.
    if (!env.demoAuthEnabled) return;
    set({ isAuthenticated: true, user: demoUser(phone) });
  },
  signOut: () => {
    resetSessionData(); // clears bookings, scan details, family list and cached queries
    set({ isAuthenticated: false, user: null });
  }
}));
