import type { PickedScanFile } from "@/features/scan/types/scanTypes";

export const MAX_SCAN_FILES = 30;
export const MAX_SCAN_FILE_BYTES = 100 * 1024 * 1024; // server limit per file
const OK_EXT = /\.(dcm|zip|pdf)$/i;

export function validateScanSelection(fileCount: number, hasConsent: boolean): string | null {
  if (fileCount < 1) return "Add at least one scan file or report.";
  if (!hasConsent) return "Please review and accept the required consent.";
  return null;
}

/** Returns an error for a file the server would reject, or null when it can be added. */
export function validateScanFile(f: { name: string; size?: number | null }, currentCount: number): string | null {
  if (currentCount >= MAX_SCAN_FILES) return `You can add up to ${MAX_SCAN_FILES} files.`;
  if (!OK_EXT.test(f.name)) return `"${f.name}" is not supported. Use DICOM (.dcm), ZIP or PDF.`;
  if (f.size === 0) return `"${f.name}" is empty.`;
  if (f.size && f.size > MAX_SCAN_FILE_BYTES) return `"${f.name}" is larger than 100 MB.`;
  return null;
}

export const isReportPdf = (f: PickedScanFile) => /\.pdf$/i.test(f.name);

export function formatBytes(n: number): string {
  if (!n) return "";
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
