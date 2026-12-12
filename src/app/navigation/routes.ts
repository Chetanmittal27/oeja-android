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
import { RekhaHomeScreen } from "@/features/rekha/screens/RekhaHomeScreen";
import { RekhaBookingsScreen } from "@/features/rekha/screens/RekhaBookingsScreen";
import { RekhaBookingDetailsScreen } from "@/features/rekha/screens/RekhaBookingDetailsScreen";
import { RekhaPaymentScreen } from "@/features/rekha/screens/RekhaPaymentScreen";
import { RekhaConfirmationScreen } from "@/features/rekha/screens/RekhaConfirmationScreen";
import { RekhaTrackingScreen } from "@/features/rekha/screens/RekhaTrackingScreen";
import { RekhaRatingScreen } from "@/features/rekha/screens/RekhaRatingScreen";
import { RekhaVisitActionsScreen } from "@/features/rekha/screens/RekhaVisitActionsScreen";
import { RekhaChatScreen } from "@/features/rekha/screens/RekhaChatScreen";
import { RekhaQrScreen } from "@/features/rekha/screens/RekhaQrScreen";
import { RekhaHandoverScreen } from "@/features/rekha/screens/RekhaHandoverScreen";
import { RekhaEmergencyScreen } from "@/features/rekha/screens/RekhaEmergencyScreen";
import { RekhaBillScreen } from "@/features/rekha/screens/RekhaBillScreen";
import { RekhaReportsScreen } from "@/features/rekha/screens/RekhaReportsScreen";
import { RekhaComplaintScreen } from "@/features/rekha/screens/RekhaComplaintScreen";
import { HospitalsScreen } from "@/features/rekha/screens/HospitalsScreen";
import { ScanCasesScreen } from "@/features/scan/screens/ScanCasesScreen";
import { ScanUploadScreen } from "@/features/scan/screens/ScanUploadScreen";
import { ScanConsentScreen } from "@/features/scan/screens/ScanConsentScreen";
import { ScanCheckoutScreen } from "@/features/scan/screens/ScanCheckoutScreen";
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
import { AdminHomeScreen } from "@/features/admin/screens/AdminHomeScreen";
import { AdminDoctorDetailScreen } from "@/features/admin/screens/AdminDoctorDetailScreen";
import { AdminUsersScreen } from "@/features/admin/screens/AdminUsersScreen";
import { AdminPartnerDetailScreen } from "@/features/admin/screens/AdminPartnerDetailScreen";
import { AdminActivePartnersScreen } from "@/features/admin/screens/AdminActivePartnersScreen";
import { AdminActivePartnerEditScreen } from "@/features/admin/screens/AdminActivePartnerEditScreen";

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
 * The single source of truth for screens in the signed-in patient stack.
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
  { name: "RekhaHome", component: RekhaHomeScreen, path: "patient/rekha" },
  { name: "RekhaBookings", component: RekhaBookingsScreen, path: "patient/rekha/bookings", sensitive: true },
  { name: "RekhaBookingDetails", component: RekhaBookingDetailsScreen, path: "patient/rekha/booking/:bookingId", sensitive: true },
  { name: "RekhaPayment", component: RekhaPaymentScreen, path: "patient/rekha/payment/:bookingId?", sensitive: true },
  { name: "RekhaConfirmation", component: RekhaConfirmationScreen, path: "patient/rekha/confirmation/:bookingId", sensitive: true },
  { name: "RekhaTracking", component: RekhaTrackingScreen, path: "rekha-tracking" },
  { name: "RekhaRating", component: RekhaRatingScreen, path: "patient/rekha/rating/:bookingId", sensitive: true },
  { name: "RekhaChat", component: RekhaChatScreen, path: "patient/rekha/chat/:bookingId", sensitive: true },
  { name: "RekhaVisitActions", component: RekhaVisitActionsScreen, path: "patient/rekha/visit/:bookingId", sensitive: true },
  { name: "RekhaQr", component: RekhaQrScreen, path: "patient/rekha/qr/:bookingId", sensitive: true },
  { name: "RekhaHandover", component: RekhaHandoverScreen, path: "patient/rekha/handover/:bookingId", sensitive: true },
  { name: "RekhaEmergency", component: RekhaEmergencyScreen, path: "patient/rekha/emergency/:bookingId", sensitive: true },
  { name: "RekhaBill", component: RekhaBillScreen, path: "patient/rekha/bill/:bookingId", sensitive: true },
  { name: "RekhaReports", component: RekhaReportsScreen, path: "patient/rekha/reports/:bookingId", sensitive: true },
  { name: "RekhaComplaint", component: RekhaComplaintScreen, path: "patient/rekha/complaint/:bookingId", sensitive: true },
  { name: "Hospitals", component: HospitalsScreen, path: "hospitals" },
  { name: "ScanCases", component: ScanCasesScreen, path: "scan/cases", sensitive: true },
  { name: "ScanUpload", component: ScanUploadScreen, path: "scan-upload", sensitive: true },
  { name: "ScanConsent", component: ScanConsentScreen, path: "scan-consent", sensitive: true },
  { name: "ScanCheckout", component: ScanCheckoutScreen, path: "scan-checkout/:caseId", sensitive: true },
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

/** Admin screens are registered only in the admin navigator. */
export const ADMIN_ROUTES: (StackRoute & { aliases?: string[] })[] = [
  { name: "AdminHome", component: AdminHomeScreen, path: "admin", aliases: ["AdminHome"] },
  { name: "AdminDoctorDetail", component: AdminDoctorDetailScreen, path: "admin/doctors/:id" },
  { name: "AdminPartnerDetail", component: AdminPartnerDetailScreen, path: "admin/applications/partners/:id" },
  { name: "AdminActivePartners", component: withScreenProtection(AdminActivePartnersScreen), path: "admin/partners",
    aliases: ["AdminActivePartner", "AdminActivePartners"] },
  { name: "AdminActivePartnerEdit", component: withScreenProtection(AdminActivePartnerEditScreen), path: "admin/partners/:id",
    aliases: ["AdminActivePartnerEdit/:id"] },
  { name: "AdminUsers", component: withScreenProtection(AdminUsersScreen), path: "admin/users" },
];

export const TAB_ROUTE_PATHS: Record<keyof MainTabParamList, string> = {
  Home: "home",
  ScanHome: "scan",
  Rekha: "rekha",
  Vault: "vault",
  Profile: "profile"
};

/** Tabs that open inside MainTabs. (The Rekha tab opens the RekhaHome stack screen instead.) */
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
