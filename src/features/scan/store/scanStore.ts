import { create } from "zustand";
import type { ScanType } from "@/features/scan/types/scanTypes";
import { SECURITY } from "@/config/security";
import { sanitizeInput } from "@/security/sanitize";
import { onSessionReset } from "@/store/sessionReset";

export const SCAN_PRICING: Record<ScanType, { from: number; hours: number; label: string; note?: string }> = {
  "X-ray": { from: 299, hours: 12, label: "Chest X-ray review" },
  "CT scan": { from: 999, hours: 24, label: "CT scan review" },
  MRI: { from: 1199, hours: 24, label: "MRI review" },
  Ultrasound: { from: 199, hours: 0, label: "Ultrasound report review", note: "report review · ₹199" }
};

export const FAMILY_DISCOUNT = 50;

interface ScanData {
  scanType: ScanType;
  reason: string;
  vaultCopy: boolean;
  sendToAbha: boolean;
  improveAi: boolean;
}

interface ScanState extends ScanData {
  set: (patch: Partial<ScanData>) => void;
}

// Privacy by default: sharing for AI improvement stays off until the user turns it on.
const initialData: ScanData = {
  scanType: "X-ray",
  reason: "Cough for 3 weeks",
  vaultCopy: true,
  sendToAbha: true,
  improveAi: false
};

export const useScanStore = create<ScanState>((set) => ({
  ...initialData,
  set: (patch) =>
    set({
      ...patch,
      ...(patch.reason !== undefined ? { reason: sanitizeInput(patch.reason, SECURITY.input.reasonMax) } : null)
    })
}));

onSessionReset(() => useScanStore.setState(initialData));
