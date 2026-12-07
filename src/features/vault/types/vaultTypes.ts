/** Record types the backend accepts (constants/vault.js). */
export type VaultRecordType = "Report" | "Prescription" | "Lab" | "Discharge" | "Bill" | "Photo";

export interface VaultMember { id: string; name: string; isSelf: boolean }

export interface VaultRecord {
  id: string;
  title: string;
  type: VaultRecordType | "Other";
  source: string;
  notes: string;
  tags: string[];
  ocrStatus: string;
  mimeType: string;
  fileSize: number | null;
  createdAt: number | null;
  abhaStatus: string;
  /** Flat label/value pairs read from the document (strings and numbers only). */
  values: { name: string; value: string }[];
}

export interface VaultOverview {
  members: VaultMember[];
  /** Records the signed-in patient owns, by backend type. */
  countsByType: Record<string, number>;
  totalOwnRecords: number;
  abha: { number: string; address: string; verified: boolean; verifiedAt: number | null };
}

export interface VaultAccessItem {
  id: string;
  doctorName: string;
  detail: string;
  scope: string[];
  requestedDays: number;
  reason: string;
  status: string;
  expiresAt: number | null;
}

export interface VaultAccess { requests: VaultAccessItem[]; grants: VaultAccessItem[] }

export interface AbdmStatus {
  linked: boolean;
  number: string;
  address: string;
  verifiedAt: number | null;
  shareConsented: boolean;
  autoShareTypes: string[];
  careContexts: number;
}
