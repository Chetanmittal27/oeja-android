export const quickActions = [
  { key: "rekha", label: "Book\nRekha", icon: "account-multiple-outline", tone: "teal", route: "BookRekha" },
  { key: "scan", label: "Scan\nopinion", icon: "line-scan", tone: "blue", route: "ScanHome", badge: "NEW" },
  { key: "doctor", label: "Talk to\ndoctor", icon: "stethoscope", tone: "green", route: "Symptoms" },
  { key: "symptoms", label: "Check\nsymptoms", icon: "message-text-outline", tone: "amber", route: "Symptoms" },
  { key: "vault", label: "Health\nVault", icon: "folder-lock-outline", tone: "indigo", route: "Vault" },
  { key: "abha", label: "ABHA\nrecords", icon: "card-account-details-outline", tone: "orange", route: "Abha" },
  { key: "meds", label: "Medicine\nreminder", icon: "pill", tone: "pink", route: "Reminders" },
  { key: "hospitals", label: "Nearby\nhospitals", icon: "hospital-box-outline", tone: "purple", route: "Hospitals" }
] as const;
