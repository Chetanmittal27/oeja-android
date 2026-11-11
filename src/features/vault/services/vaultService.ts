import type { VaultRecord } from "@/features/vault/types/vaultTypes";

export const demoVaultRecords: VaultRecord[] = [
  { id: "vr1", title: "Chest X-ray + Oeja report", member: "Ramesh", date: "21 Oct", source: "OejaScan", category: "Scan", urgent: true },
  { id: "vr2", title: "Lipid profile", member: "Ramesh", date: "12 Oct", source: "Dr Lal PathLabs", category: "Lab test" },
  { id: "vr3", title: "Prescription — Cardiology", member: "Ramesh", date: "3 Oct", source: "AIIMS", category: "Prescription" },
  { id: "vr4", title: "Pharmacy bill", member: "Ramesh", date: "3 Oct", source: "Added by Rekha", category: "Bill" },
  { id: "vr5", title: "Thyroid (TSH)", member: "Sunita", date: "18 Sep", source: "Metropolis", category: "Lab test" }
];

export const recentRecordTiles = [
  { id: "vr2", title: "Lipid profile", sub: "Dr Lal PathLabs · 12 Oct · Ramesh", icon: "file-document-outline", tone: "indigo" },
  { id: "vr3", title: "Prescription", sub: "Dr A. Mehta, AIIMS · 3 Oct · Ramesh", icon: "pill", tone: "green" }
] as const;
