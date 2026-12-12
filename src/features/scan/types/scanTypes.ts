import type { DemoPayment } from "@/features/care/services/demoRazorpay";

export type ScanType = "X-ray" | "CT scan" | "MRI";
export type ScanChannel = "phone_file" | "cd_web_folder" | "centre_link" | "film_photo";
export type ScanFileRole = "scan_dicom" | "centre_report" | "patient_document" | "film_photo";
export type ScanTier = "normal_24h" | "urgent_1h";
export interface ScanIntake {
  scanType: ScanType;
  reason: string;
  medicalHistory: string;
  question: string;
  familyAccessId: string | null;
  dependent: { patientName: string; patientAge: string; patientGender: "" | "Male" | "Female" | "Other" } | null;
  channel: ScanChannel;
  turnaroundTier: ScanTier;
  filmPhotoWarningAccepted: boolean;
  centreLink: string;
  centreName: string;
  guardianConfirmed: boolean;
}

/** Backend modality code sent when creating a case. */
export const SCAN_MODALITY: Record<ScanType, string> = { "X-ray": "CR", "CT scan": "CT", MRI: "MR" };

export type CaseStage = "in_progress" | "ready" | "closed";

export interface ScanCase {
  id: string;
  caseNo: string;
  title: string;
  member: string;
  status: string;
  stage: CaseStage;
  label: string;
  detail: string;
  dueAt: number | null;
  createdAt: number | null;
  urgent: boolean;
  tier: ScanTier;
  modality: string;
  paymentStatus: string;
  demoReceipt: DemoPayment | null;
}

export interface ScanStep { title: string; sub: string; state: "done" | "active" | "todo" }

export interface ScanCaseDetail extends ScanCase {
  steps: ScanStep[];
  note: string;
  fileCount: number;
  canAddFiles: boolean;
  checkedAt: number | null;
  assignedAt: number | null;
  consents: string[];
  paymentReceipt: ScanVerifiedReceipt | null;
}

export interface ScanFamilyMember { accessId: string; name: string }

export type ScanConsentType = "second_opinion" | "research" | "abha_link" | "paid_vault";

export interface ScanPolicy {
  type: ScanConsentType;
  version: string;
  title: string;
  text: string;
  titleHi: string;
  textHi: string;
}

export interface ScanBootstrap {
  prices: Partial<Record<ScanType, number>>;
  vaultAddOn: number;
  urgentSurcharge: number;
  normalHours: number | null;
  urgentMinutes: number | null;
  modalities: Partial<Record<ScanType, string>>;
  allowFilmPhoto: boolean;
  paymentAvailable: boolean;
  policies: ScanPolicy[];
  requiredHistory: boolean;
  members: ScanFamilyMember[];
}

export interface ScanReportData {
  caseId: string;
  caseNo: string;
  summary: string;
  summaryHindi: string;
  clinicalHistory: string;
  technique: string;
  findings: string;
  impression: string;
  recommendations: string;
  disclaimer: string;
  urgent: boolean;
  reviewer: string;
  registration: string;
  signedAt: number | null;
  deliveredAt: number | null;
  vaultRecordId: string;
  vaultPatientId: string;
  abhaLinked: boolean;
  comparison: string;
}

export interface PickedScanFile { uri: string; name: string; size: number; mimeType: string; role: ScanFileRole; file?: File }

export interface ScanSubmission {
  id: string;
  caseNo: string;
  amount: number | null;
  urgentMessage: string;
  requiresPayment: boolean;
  includesPaidVault: boolean;
  status: string;
}

export interface ScanPaymentState {
  status: string;
  checkoutUrl: string;
}

export interface ScanConsentSelection {
  language: "en" | "hi";
  research: boolean;
  abhaLink: boolean;
  paidVault: boolean;
  isMinorOrManaged: boolean;
}

export interface ScanVerifiedReceipt {
  amount: number;
  status: string;
  authorizedAt: number;
  capturedAt: number | null;
  refundedAt: number | null;
}
