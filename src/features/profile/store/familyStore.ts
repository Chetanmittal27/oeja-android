import { create } from "zustand";
import { SECURITY } from "@/config/security";
import { sanitizeText } from "@/security/sanitize";
import { onSessionReset } from "@/store/sessionReset";
import { isValidAge, isValidPersonName } from "@/utils/validationUtils";

export type FamilyStatus = "Owner" | "Managed" | "Can book" | "Parent consent";

export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  age: number;
  initials: string;
  /** Pastel avatar background / foreground. */
  tint: { bg: string; fg: string };
  status: FamilyStatus;
  oejaId?: string;
  city?: string;
  minor?: boolean;
}

interface FamilyState {
  members: FamilyMember[];
  /** Returns false (and adds nothing) when the member fails validation. */
  addMember: (member: FamilyMember) => boolean;
}

const initialMembers: FamilyMember[] = [
  { id: "sunita", name: "Sunita Sharma", relation: "You", age: 62, initials: "S", tint: { bg: "#EEE9FB", fg: "#6B4FC4" }, status: "Owner", oejaId: "OJ-4821-7730" },
  { id: "ramesh", name: "Ramesh Sharma", relation: "Husband", age: 66, initials: "R", tint: { bg: "#DDF3EF", fg: "#0F8B8D" }, status: "Managed" },
  { id: "ankit", name: "Ankit Sharma", relation: "Son", age: 34, initials: "A", tint: { bg: "#E6EEFC", fg: "#2C5FA8" }, status: "Can book", city: "Bengaluru" },
  { id: "riya", name: "Riya Sharma", relation: "Granddaughter", age: 9, initials: "R", tint: { bg: "#FAE6F2", fg: "#B8398A" }, status: "Parent consent", minor: true }
];

export const useFamilyStore = create<FamilyState>((set, get) => ({
  members: initialMembers,
  addMember: (member) => {
    const { members } = get();
    const name = sanitizeText(member.name, SECURITY.input.nameMax);
    const valid =
      isValidPersonName(name) &&
      isValidAge(member.age) &&
      members.length < SECURITY.input.maxFamilyMembers &&
      !members.some((m) => m.id === member.id);
    if (!valid) return false;

    // Children are always flagged as minors so parental-consent rules cannot be skipped.
    set({ members: [...members, { ...member, name, minor: member.minor || member.age < 18 }] });
    return true;
  }
}));

onSessionReset(() => useFamilyStore.setState({ members: initialMembers }));
