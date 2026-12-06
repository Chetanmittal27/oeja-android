import { create } from "zustand";
import type { PickedScanFile, ScanType } from "@/features/scan/types/scanTypes";
import { SECURITY } from "@/config/security";
import { sanitizeInput } from "@/security/sanitize";
import { onSessionReset } from "@/store/sessionReset";

interface ScanData {
  scanType: ScanType;
  reason: string;
  /** Linked family member the case is for; null means the signed-in patient. */
  familyAccessId: string | null;
  files: PickedScanFile[];
  paidVault: boolean;
  sendToAbha: boolean;
  improveAi: boolean;
}

interface ScanState extends ScanData {
  set: (patch: Partial<ScanData>) => void;
  reset: () => void;
}

// Privacy by default: every optional consent stays off until the user turns it on.
const initialData: ScanData = {
  scanType: "X-ray",
  reason: "",
  familyAccessId: null,
  files: [],
  paidVault: false,
  sendToAbha: false,
  improveAi: false
};

export const useScanStore = create<ScanState>((set) => ({
  ...initialData,
  set: (patch) =>
    set({
      ...patch,
      ...(patch.reason !== undefined ? { reason: sanitizeInput(patch.reason, SECURITY.input.reasonMax) } : null)
    }),
  reset: () => set(initialData)
}));

onSessionReset(() => useScanStore.setState(initialData));
