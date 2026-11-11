import { create } from "zustand";
import type { AccountRole, OejaUser } from "@/types/user";
import { env } from "@/config/env";
import { maskPhone } from "@/security/privacy";
import { resetSessionData } from "@/store/sessionReset";

interface AuthState {
  isAuthenticated: boolean;
  user: OejaUser | null;
  /** Mobile-OTP sign-in (demo). */
  signInDemo: (phone: string) => void;
  /**
   * Email + password sign-in (demo). Returns false when demo sign-in is not allowed in this build.
   * Replace the body with a real call to your MERN auth endpoint; the navigator reacts to the store.
   */
  signInWithEmailDemo: (email: string) => boolean;
  /** Opens the signed-in app right after a registration finishes (demo). Returns false when not allowed. */
  signInAfterRegistration: (role: AccountRole, name: string) => boolean;
  signOut: () => void;
}

const demoUser = (phone: string): OejaUser => ({
  id: "demo-user-001",
  name: "Sunita Sharma",
  // Data minimisation: the full number is never kept in app state.
  phone: maskPhone(phone),
  language: "en",
  role: "patient",
  isDemoUser: true
});

/** "priya.sharma@x.com" -> "Priya Sharma". Only used for the demo greeting. */
function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "";
  const words = local.split(/[._-]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1));
  return words.join(" ") || "Oeja User";
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: env.skipLogin,
  user: env.skipLogin ? demoUser("9811000047") : null,
  signInDemo: (phone) => {
    // Defence in depth: a production build can never be signed in with the demo flow.
    if (!env.demoAuthEnabled) return;
    set({ isAuthenticated: true, user: demoUser(phone) });
  },
  signInWithEmailDemo: (email) => {
    if (!env.demoAuthEnabled) return false;
    set({
      isAuthenticated: true,
      user: { id: "demo-user-002", name: nameFromEmail(email), language: "en", role: "patient", isDemoUser: true }
    });
    return true;
  },
  signInAfterRegistration: (role, name) => {
    if (!env.demoAuthEnabled) return false;
    set({
      isAuthenticated: true,
      user: { id: `demo-${role}-001`, name: name.trim() || "Oeja User", language: "en", role, isDemoUser: true }
    });
    return true;
  },
  signOut: () => {
    resetSessionData(); // clears bookings, scan details, family list and cached queries
    set({ isAuthenticated: false, user: null });
  }
}));
