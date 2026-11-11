export type ScanType = "X-ray" | "CT scan" | "MRI" | "Ultrasound";
export interface ScanCase {
  id: string;
  title: string;
  member: string;
  status: "Ready" | "Reading" | "Uploading";
  detail?: string;
  expected?: string;
}
