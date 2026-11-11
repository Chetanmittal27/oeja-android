export function validateScanSelection(fileCount: number, hasConsent: boolean): string | null {
  if (fileCount < 1) return "Add at least one scan file or report.";
  if (!hasConsent) return "Please review and accept the required consent.";
  return null;
}
