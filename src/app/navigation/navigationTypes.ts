import type { NavigatorScreenParams } from "@react-navigation/native";

/** Opened for unknown routes. `route` is the name that was requested (shown in development only). */
export type NotFoundParams = { route?: string } | undefined;

/** Params for the Create Account screen. `role: "volunteer"` reopens it prefilled from the volunteer wizard (Review > Edit). */
export type CreateAccountParams = { role?: "volunteer" } | undefined;

export type AuthStackParamList = {
  Welcome: undefined;
  Care: undefined;
  // --- Registration & email sign-in (src/features/registration) ---
  CreateAccount: CreateAccountParams;
  EmailSignIn: undefined;
  ForgotPassword: undefined;
  StaffOtp: undefined; // step 2 of staff sign-in; the challenge itself is kept in memory, never in params
  DoctorBasicInfo: undefined;
  DoctorProfessional: undefined;
  DoctorClinic: undefined;
  DoctorDocuments: undefined;
  VolunteerSkills: undefined;
  VolunteerIdentity: undefined;
  VolunteerReview: undefined;
  PartnerType: undefined;
  PartnerAccount: undefined;
  HospitalOrganization: undefined;
  HospitalFacilities: undefined;
  HospitalDocuments: undefined;
  HospitalReview: undefined;
  PharmacyOrganization: undefined;
  PharmacyServices: undefined;
  PharmacyDocuments: undefined;
  PharmacyReview: undefined;
  LabOrganization: undefined;
  LabServices: undefined;
  LabDocuments: undefined;
  LabReview: undefined;
  AmbulanceOrganization: undefined;
  AmbulanceFleet: undefined;
  AmbulanceDocuments: undefined;
  AmbulanceReview: undefined;
  NotFound: NotFoundParams;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Notifications: undefined;
  PatientAppointments: undefined;
  PatientAppointmentDetail: { appointmentId: string };
  BookAppointment: undefined;
  PatientMedicalRecords: undefined;
  PatientAiAnalysis: undefined;
  BookRekha: undefined;
  RekhaHourlyBooking: undefined;
  RekhaHome: undefined;
  RekhaBookings: undefined;
  RekhaBookingDetails: { bookingId: string };
  RekhaPayment: { bookingId: string };
  RekhaConfirmation: { bookingId: string; showCompletion?: boolean };
  RekhaTracking: { bookingId?: string } | undefined;
  RekhaRating: { bookingId: string };
  RekhaChat: { bookingId: string };
  RekhaVisitActions: { bookingId: string };
  RekhaQr: { bookingId: string };
  RekhaHandover: { bookingId: string };
  RekhaEmergency: { bookingId: string };
  RekhaBill: { bookingId: string };
  RekhaReports: { bookingId: string };
  RekhaComplaint: { bookingId: string };
  Hospitals: undefined;
  ScanHome: undefined;
  ScanCases: undefined;
  ScanUpload: undefined;
  ScanConsent: undefined;
  ScanCheckout: { caseId: string };
  ScanSettings: undefined;
  ScanComplaint: { caseId?: string } | undefined;
  ScanStatus: { caseId?: string } | undefined;
  ScanReport: { caseId?: string } | undefined;
  Vault: undefined;
  VaultRecord: { id?: string; patientId?: string } | undefined;
  VaultUpload: undefined;
  VaultSharing: undefined;
  VaultInsights: { patientId?: string } | undefined;
  Abha: undefined;
  VaultAccess: undefined;
  Care: undefined;
  Symptoms: undefined;
  SOS: undefined;
  Reminders: undefined;
  Profile: undefined;
  Family: undefined;
  Privacy: undefined;
  Plans: undefined;
  Partner: undefined;
  VolunteerDashboard: undefined;
  AdminHome: { tab?: "dashboard" | "doctors" | "partners" | "reports" | "profile" } | undefined;
  AdminUsers: undefined;
  AdminDoctorDetail: { id: string };
  AdminPartnerDetail: { id: string };
  AdminActivePartners: undefined;
  AdminActivePartnerEdit: { id: string };
  DoctorDashboard: undefined;
  PartnerDashboard: undefined;
  RouteExplorer: undefined;
  NotFound: NotFoundParams;
};

export type MainTabParamList = {
  Home: undefined;
  ScanHome: undefined;
  Rekha: undefined;
  Vault: undefined;
  Profile: undefined;
};
