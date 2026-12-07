import type { ScanFileRole } from "@/features/scan/types/scanTypes";

export const MAX_SCAN_FILES = 30;
export const MAX_SCAN_FILE_BYTES = 1024 * 1024 * 1024; // 1 GB per file (matches the backend upload limit)
const acceptedExtensions: Record<ScanFileRole, RegExp> = {
  scan_dicom: /\.(dcm|zip)$/i,
  film_photo: /\.(jpg|jpeg|png)$/i,
  patient_document: /\.(pdf|jpg|jpeg|png)$/i,
  centre_report: /\.(pdf|jpg|jpeg|png)$/i,
};

/** Returns an error for a file the server would reject, or null when it can be added. */
export function validateScanFile(f: { name: string; size?: number | null }, currentCount: number, role: ScanFileRole): string | null {
  if (currentCount >= MAX_SCAN_FILES) return `You can add up to ${MAX_SCAN_FILES} files.`;
  if (!acceptedExtensions[role].test(f.name)) return `"${f.name}" is not supported for this attachment type.`;
  if (f.size === 0) return `"${f.name}" is empty.`;
  if (f.size && f.size > MAX_SCAN_FILE_BYTES) return `"${f.name}" is larger than 1 GB.`;
  return null;
}

export function formatBytes(n: number): string {
  if (!n) return "";
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  if (n < 1024 ** 3) return `${(n / (1024 * 1024)).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}
