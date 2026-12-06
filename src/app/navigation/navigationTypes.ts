import type { NavigatorScreenParams } from "@react-navigation/native";

/** Opened for unknown routes. `route` is the name that was requested (shown in development only). */
export type NotFoundParams = { route?: string } | undefined;

/** Params for the Create Account screen. `role: "volunteer"` reopens it prefilled from the volunteer wizard (Review > Edit). */
export type CreateAccountParams = { role?: "volunteer" } | undefined;

export type AuthStackParamList = {
  Welcome: undefined;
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
  BookRekha: undefined;
  RekhaPayment: undefined;
  RekhaTracking: undefined;
  RekhaRating: undefined;
  Hospitals: undefined;
  ScanHome: undefined;
  ScanUpload: undefined;
  ScanConsent: undefined;
  ScanStatus: undefined;
  ScanReport: undefined;
  Vault: undefined;
  VaultRecord: undefined;
  Abha: undefined;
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
  AdminDoctorDetail: { id: string };
  AdminPartnerDetail: { id: string };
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
