export const quickActions = [
  { key: "appointment", label: "Book\nAppointment", icon: "calendar-plus", tone: "green", route: "BookAppointment" },
  { key: "rekha", label: "Book\nRekha", icon: "account-multiple-outline", tone: "teal", route: "RekhaHome" },
  { key: "scan", label: "OejaScan", icon: "line-scan", tone: "blue", route: "ScanHome" },
  { key: "chat", label: "Health\nChat", icon: "message-text-outline", tone: "amber", route: "Symptoms" },
  { key: "records", label: "Medical\nRecords", icon: "file-document-outline", tone: "pink", route: "PatientMedicalRecords" },
  { key: "vault", label: "Vault &\nABHA", icon: "folder-lock-outline", tone: "indigo", route: "Vault" },
  { key: "vault-access", label: "Vault\nAccess", icon: "shield-account-outline", tone: "orange", route: "VaultAccess" },
  { key: "analysis", label: "AI\nAnalysis", icon: "brain", tone: "purple", route: "PatientAiAnalysis" },
] as const;
