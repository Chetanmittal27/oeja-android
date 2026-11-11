import type { ScanCase } from "@/features/scan/types/scanTypes";

export const demoScanCases: ScanCase[] = [
  { id: "OS-20418", title: "Chest X-ray", member: "Ramesh", status: "Ready", detail: "signed today 7:40 AM" },
  { id: "OS-20431", title: "CT Abdomen", member: "Sunita", status: "Reading", detail: "radiologist reading", expected: "Today, 6:30 PM" }
];

export const scanTypes = [
  { type: "X-ray", price: "from ₹299 · 12 h" },
  { type: "CT scan", price: "from ₹999 · 24 h" },
  { type: "MRI", price: "from ₹1,199 · 24 h" },
  { type: "Ultrasound", price: "report review · ₹199" }
] as const;

export const demoUploadFiles = [
  { id: "f1", name: "CXR_PA_view.dcm", size: "14.2 MB", kind: "dicom", state: "uploaded" },
  { id: "f2", name: "CXR_LAT_view.dcm", size: "11.8 MB", kind: "dicom", state: "uploading" },
  { id: "f3", name: "Lab_report_Oct.pdf", size: "420 KB", kind: "pdf", state: "uploaded" }
] as const;

export const reasons = ["Cough for 3 weeks", "Doctor unsure", "Before surgery", "Peace of mind"];

export async function createDemoScanCase() {
  // File transfer and radiologist workflow require a real secure backend.
  return { id: "OS-DEMO-001", status: "Uploading" as const, demo: true };
}
