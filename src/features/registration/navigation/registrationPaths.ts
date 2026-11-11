/**
 * Single table of every registration screen: its route name, the legacy Expo-Router path it
 * used to have (so the ported screens keep working unchanged) and its web URL.
 * Components are attached in registrationRoutes.tsx; keeping them apart avoids an import cycle
 * (screens -> regRouter -> this file).
 */
export const REGISTRATION_TABLE = [
  { name: "CreateAccount", legacy: "/create-account", path: "register" },
  { name: "EmailSignIn", legacy: "/signin", path: "signin" },
  { name: "DoctorBasicInfo", legacy: "/doctor/basic-info", path: "register/doctor/basic-info" },
  { name: "DoctorProfessional", legacy: "/doctor/professional-details", path: "register/doctor/professional-details" },
  { name: "DoctorClinic", legacy: "/doctor/clinic-information", path: "register/doctor/clinic-information" },
  { name: "DoctorDocuments", legacy: "/doctor/upload-documents", path: "register/doctor/upload-documents" },
  { name: "VolunteerSkills", legacy: "/volunteer/skills-availability", path: "register/volunteer/skills-availability" },
  { name: "VolunteerIdentity", legacy: "/volunteer/identity-verification", path: "register/volunteer/identity-verification" },
  { name: "VolunteerReview", legacy: "/volunteer/review", path: "register/volunteer/review" },
  { name: "PartnerType", legacy: "/partner/partner-type", path: "register/partner/partner-type" },
  { name: "HospitalOrganization", legacy: "/partner/hospital/organization", path: "register/partner/hospital/organization" },
  { name: "HospitalFacilities", legacy: "/partner/hospital/facilities", path: "register/partner/hospital/facilities" },
  { name: "HospitalDocuments", legacy: "/partner/hospital/upload-documents", path: "register/partner/hospital/upload-documents" },
  { name: "HospitalReview", legacy: "/partner/hospital/review", path: "register/partner/hospital/review" }
] as const;

export type RegistrationRouteName = (typeof REGISTRATION_TABLE)[number]["name"];

/** Auth-stack screens that are not part of the registration table. */
export const EXTRA_LEGACY_PATHS = { "/login": "Login" } as const;

export const LEGACY_PATH_TO_ROUTE: Record<string, string> = {
  ...Object.fromEntries(REGISTRATION_TABLE.map((row) => [row.legacy, row.name])),
  ...EXTRA_LEGACY_PATHS
};
