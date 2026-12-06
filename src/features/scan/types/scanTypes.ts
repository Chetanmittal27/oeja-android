export type ScanType = "X-ray" | "CT scan" | "MRI";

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
}

export interface ScanStep { title: string; sub: string; state: "done" | "active" | "todo" }

export interface ScanCaseDetail extends ScanCase {
  steps: ScanStep[];
  progress: number;
  note: string;
  fileCount: number;
}

export interface ScanFamilyMember { accessId: string; name: string }

export interface ScanBootstrap {
  prices: Partial<Record<ScanType, number>>;
  vaultAddOn: number;
  urgentSurcharge: number;
  normalHours: number | null;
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
  pdfUrl: string;
}

export interface PickedScanFile { uri: string; name: string; size: number; mimeType: string }
