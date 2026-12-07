import { create } from "zustand";
import type { PickedScanFile, ScanIntake, ScanSubmission } from "@/features/scan/types/scanTypes";
import { SECURITY } from "@/config/security";
import { sanitizeInput } from "@/security/sanitize";
import { onSessionReset } from "@/store/sessionReset";

interface ScanData extends ScanIntake {
  files: PickedScanFile[];
  improveAi: boolean;
  clinicalConsent: boolean;
  paidVault: boolean;
  requestId: string | null;
  submission: ScanSubmission | null;
  uploaded: string[];
  linkSubmitted: boolean;
  consentSubmitted: boolean;
}

interface ScanState extends ScanData {
  set: (patch: Partial<ScanData>) => void;
  reset: () => void;
}

// Privacy by default: every optional consent stays off until the user turns it on.
const initialData: ScanData = {
  scanType: "X-ray",
  reason: "",
  medicalHistory: "",
  question: "",
  familyAccessId: null,
  dependent: null,
  channel: "phone_file",
  turnaroundTier: "normal_24h",
  filmPhotoWarningAccepted: false,
  centreLink: "",
  centreName: "",
  files: [],
  improveAi: false,
  guardianConfirmed: false,
  clinicalConsent: false,
  paidVault: false,
  requestId: null,
  submission: null,
  uploaded: [],
  linkSubmitted: false,
  consentSubmitted: false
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
