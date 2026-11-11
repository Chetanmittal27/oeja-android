import type { NotificationItem } from "@/features/home/types/homeTypes";

export const demoNotifications: NotificationItem[] = [
  { id: "n1", title: "Your report is ready", description: "Chest X-ray · Ramesh · tap to view", time: "2m", group: "Today", category: "Reports", icon: "file-document-outline", tone: "blue", route: "ScanReport" },
  { id: "n2", title: "Pooja is at Gate 2", description: "Rekha visit · AIIMS OPD", time: "1h", group: "Today", category: "Rekha", icon: "account-multiple-outline", tone: "teal", route: "RekhaTracking" },
  { id: "n3", title: "Consent request", description: "Max Saket wants 2 records · approve", time: "", group: "Today", category: "ABHA", icon: "card-account-details-outline", tone: "orange", route: "Abha", action: "Action" },
  { id: "n4", title: "Medicine time", description: "Ramesh · Telma 40 · evening", time: "5h", group: "Earlier", category: "Care", icon: "pill", tone: "pink", route: "Reminders" },
  { id: "n5", title: "Payment received", description: "₹149 · Rekha visit · UPI", time: "1d", group: "Earlier", category: "Payments", icon: "wallet-outline", tone: "green", route: "RekhaPayment" },
  { id: "n6", title: "3 files added to Vault", description: "Uploaded by Ankit", time: "2d", group: "Earlier", category: "Vault", icon: "tray-arrow-up", tone: "indigo", route: "Vault" }
];

export const quickActions = [
  { key: "rekha", label: "Book\nRekha", icon: "account-multiple-outline", tone: "teal", route: "BookRekha" },
  { key: "scan", label: "Scan\nopinion", icon: "line-scan", tone: "blue", route: "ScanHome", badge: "NEW" },
  { key: "doctor", label: "Doctor\n₹50", icon: "stethoscope", tone: "green", route: "Symptoms" },
  { key: "symptoms", label: "Check\nsymptoms", icon: "message-text-outline", tone: "amber", route: "Symptoms" },
  { key: "vault", label: "Health\nVault", icon: "folder-lock-outline", tone: "indigo", route: "Vault" },
  { key: "abha", label: "ABHA\nrecords", icon: "card-account-details-outline", tone: "orange", route: "Abha" },
  { key: "meds", label: "Medicine\nreminder", icon: "pill", tone: "pink", route: "Reminders" },
  { key: "hospitals", label: "Nearby\nhospitals", icon: "hospital-box-outline", tone: "purple", route: "Hospitals" }
] as const;
