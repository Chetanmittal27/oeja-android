import type React from "react";
import { env } from "@/config/env";
import { withScreenProtection } from "@/security/ScreenProtection";
import type { AppStackParamList, MainTabParamList } from "./navigationTypes";

import { NotificationsScreen } from "@/features/home/screens/NotificationsScreen";
import { PatientAppointmentDetailScreen } from "@/features/care/screens/PatientAppointmentDetailScreen";
import { BookAppointmentScreen, PatientAppointmentsScreen } from "@/features/care/screens/PatientAppointmentsScreen";
import { PatientMedicalRecordsScreen } from "@/features/care/screens/PatientMedicalRecordsScreen";
import { PatientAiAnalysisScreen } from "@/features/care/screens/PatientAiAnalysisScreen";
import { BookRekhaScreen } from "@/features/rekha/screens/BookRekhaScreen";
import { RekhaHourlyBookingScreen } from "@/features/rekha/screens/RekhaHourlyBookingScreen";
import { RekhaBookingsScreen } from "@/features/rekha/screens/RekhaBookingsScreen";
import { RekhaPaymentScreen } from "@/features/rekha/screens/RekhaPaymentScreen";
import { RekhaTrackingScreen } from "@/features/rekha/screens/RekhaTrackingScreen";
import { RekhaChatScreen } from "@/features/rekha/screens/RekhaChatScreen";
import { RekhaVisitActionsScreen } from "@/features/rekha/screens/RekhaVisitActionsScreen";
import { RekhaRatingScreen } from "@/features/rekha/screens/RekhaRatingScreen";
import { HospitalsScreen } from "@/features/rekha/screens/HospitalsScreen";
import { ScanCasesScreen } from "@/features/scan/screens/ScanCasesScreen";
import { ScanUploadScreen } from "@/features/scan/screens/ScanUploadScreen";
import { ScanConsentScreen } from "@/features/scan/screens/ScanConsentScreen";
import { ScanComplaintScreen, ScanSettingsScreen } from "@/features/scan/screens/ScanSettingsScreen";
import { ScanStatusScreen } from "@/features/scan/screens/ScanStatusScreen";
import { ScanReportScreen } from "@/features/scan/screens/ScanReportScreen";
import { VaultRecordScreen } from "@/features/vault/screens/VaultRecordScreen";
import { VaultUploadScreen } from "@/features/vault/screens/VaultUploadScreen";
import { VaultSharingScreen } from "@/features/vault/screens/VaultSharingScreen";
import { VaultInsightsScreen } from "@/features/vault/screens/VaultInsightsScreen";
import { AbhaScreen, VaultAccessScreen } from "@/features/vault/screens/AbhaScreen";
import { SymptomsScreen } from "@/features/care/screens/SymptomScreen";
import { AskDocScreen } from "@/features/askdoc/screens/AskDocScreen";
import { SOSScreen } from "@/features/care/screens/SOSScreen";
import { RemindersScreen } from "@/features/care/screens/RemindersScreen";
import { FamilyScreen } from "@/features/profile/screens/FamilyScreen";
import { PrivacyScreen } from "@/features/profile/screens/PrivacyScreen";
import { PlansScreen } from "@/features/profile/screens/PlansScreen";
import { PartnerScreen } from "@/features/partner/screens/PartnerScreen";
import { RouteExplorerScreen } from "@/features/dev/screens/RouteExplorerScreen";

export type StackRouteName = Exclude<keyof AppStackParamList, "MainTabs" | "NotFound">;

interface StackRoute {
  name: StackRouteName;
  component: React.ComponentType<any>;
  /** URL path on the web build. */
  path: string;
  /** Shows medical information: screenshots and screen recording are blocked while it is open. */
  sensitive?: boolean;
  /** Developer tool: only registered when env.routeExplorerEnabled is true. */
  devOnly?: boolean;
}

/**
 * The single source of truth for every screen in the signed-in stack.
 * The navigator, the web links and the "does this route exist?" check all read from here,
 * so adding a screen means adding one line.
 */
const definitions: StackRoute[] = [
  { name: "Notifications", component: NotificationsScreen, path: "notifications", sensitive: true },
  { name: "PatientAppointments", component: PatientAppointmentsScreen, path: "patient/appointments", sensitive: true },
  { name: "BookAppointment", component: BookAppointmentScreen, path: "patient/appointments/book", sensitive: true },
  { name: "PatientAppointmentDetail", component: PatientAppointmentDetailScreen, path: "patient/appointments/:appointmentId", sensitive: true },
  { name: "PatientMedicalRecords", component: PatientMedicalRecordsScreen, path: "patient/records", sensitive: true },
  { name: "PatientAiAnalysis", component: PatientAiAnalysisScreen, path: "patient/ai-analysis", sensitive: true },
  { name: "BookRekha", component: BookRekhaScreen, path: "book-rekha" },
  { name: "RekhaHourlyBooking", component: RekhaHourlyBookingScreen, path: "patient/rekha/hourly", sensitive: true },
  { name: "RekhaBookings", component: RekhaBookingsScreen, path: "patient/rekha/bookings", sensitive: true },
  { name: "RekhaPayment", component: RekhaPaymentScreen, path: "rekha-payment" },
  { name: "RekhaTracking", component: RekhaTrackingScreen, path: "rekha-tracking" },
  { name: "RekhaChat", component: RekhaChatScreen, path: "patient/rekha/visit/:bookingId/chat", sensitive: true },
  { name: "RekhaVisitActions", component: RekhaVisitActionsScreen, path: "patient/rekha/visit/:bookingId", sensitive: true },
  { name: "RekhaRating", component: RekhaRatingScreen, path: "rekha-rating" },
  { name: "Hospitals", component: HospitalsScreen, path: "hospitals" },
  { name: "ScanCases", component: ScanCasesScreen, path: "scan/cases", sensitive: true },
  { name: "ScanUpload", component: ScanUploadScreen, path: "scan-upload", sensitive: true },
  { name: "ScanConsent", component: ScanConsentScreen, path: "scan-consent", sensitive: true },
  { name: "ScanSettings", component: ScanSettingsScreen, path: "scan/consents", sensitive: true },
  { name: "ScanComplaint", component: ScanComplaintScreen, path: "scan/complaints", sensitive: true },
  { name: "ScanStatus", component: ScanStatusScreen, path: "scan-status", sensitive: true },
  { name: "ScanReport", component: ScanReportScreen, path: "scan-report", sensitive: true },
  { name: "VaultRecord", component: VaultRecordScreen, path: "vault-record", sensitive: true },
  { name: "VaultUpload", component: VaultUploadScreen, path: "patient/vault/upload", sensitive: true },
  { name: "VaultSharing", component: VaultSharingScreen, path: "patient/vault/sharing", sensitive: true },
  { name: "VaultInsights", component: VaultInsightsScreen, path: "patient/vault/insights", sensitive: true },
  { name: "Abha", component: AbhaScreen, path: "abha", sensitive: true },
  { name: "VaultAccess", component: VaultAccessScreen, path: "patient/vault/access", sensitive: true },
  { name: "Care", component: AskDocScreen, path: "care", sensitive: true },
  { name: "Symptoms", component: SymptomsScreen, path: "symptoms", sensitive: true },
  { name: "SOS", component: SOSScreen, path: "sos" },
  { name: "Reminders", component: RemindersScreen, path: "reminders" },
  { name: "Family", component: FamilyScreen, path: "family" },
  { name: "Privacy", component: PrivacyScreen, path: "privacy" },
  { name: "Plans", component: PlansScreen, path: "plans" },
  { name: "Partner", component: PartnerScreen, path: "partner" },
  { name: "RouteExplorer", component: RouteExplorerScreen, path: "route-explorer", devOnly: true }
];

export const STACK_ROUTES = definitions
  .filter((route) => !route.devOnly || env.routeExplorerEnabled)
  .map((route) => (route.sensitive ? { ...route, component: withScreenProtection(route.component) } : route));

export const TAB_ROUTE_PATHS: Record<keyof MainTabParamList, string> = {
  Home: "home",
  ScanHome: "scan",
  Rekha: "rekha",
  Vault: "vault",
  Profile: "profile"
};

/** Tabs that open inside MainTabs. (The Rekha tab opens the BookRekha stack screen instead.) */
export const TAB_ROUTE_NAMES: readonly string[] = ["Home", "ScanHome", "Vault", "Profile"];

const KNOWN_ROUTES = new Set<string>([
  "MainTabs",
  "Rekha",
  ...TAB_ROUTE_NAMES,
  ...STACK_ROUTES.map((route) => route.name)
]);

/** True only for screens that really exist in this build. */
export function isKnownRoute(name: unknown): name is string {
  return typeof name === "string" && KNOWN_ROUTES.has(name);
}
