export type NotificationCategory = "Rekha" | "Reports" | "ABHA" | "Payments" | "Vault" | "Care";

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  group: "Today" | "Earlier";
  category: NotificationCategory;
  icon: string;
  tone: "blue" | "teal" | "orange" | "pink" | "green" | "indigo";
  route?: string;
  appointmentId?: string;
  scanCaseId?: string;
  bookingId?: string;
  action?: string;
  read?: boolean;
}
