export interface VaultRecord {
  id: string;
  title: string;
  member: string;
  date: string;
  source: string;
  category: "Scan" | "Lab test" | "Prescription" | "Bill" | "Discharge";
  urgent?: boolean;
}
