/**
 * Single table of every registration screen: its route name, the legacy Expo-Router path it
 * used to have (so the ported screens keep working unchanged) and its web URL.
 * Components are attached in registrationRoutes.tsx; keeping them apart avoids an import cycle
 * (screens -> regRouter -> this file).
 */
export const REGISTRATION_TABLE = [
  { name: "CreateAccount", legacy: "/create-account", path: "register" },
  { name: "EmailSignIn", legacy: "/signin", path: "signin" },
  { name: "ForgotPassword", legacy: "/forgot-password", path: "forgot-password" },

  { name: "DoctorBasicInfo", legacy: "/doctor/basic-info", path: "register/doctor/basic-info" },
  { name: "DoctorProfessional", legacy: "/doctor/professional-details", path: "register/doctor/professional-details" },
  { name: "DoctorClinic", legacy: "/doctor/clinic-information", path: "register/doctor/clinic-information" },
  { name: "DoctorDocuments", legacy: "/doctor/upload-documents", path: "register/doctor/upload-documents" },

  { name: "VolunteerSkills", legacy: "/volunteer/skills-availability", path: "register/volunteer/skills-availability" },
  { name: "VolunteerIdentity", legacy: "/volunteer/identity-verification", path: "register/volunteer/identity-verification" },
  { name: "VolunteerReview", legacy: "/volunteer/review", path: "register/volunteer/review" },

  { name: "PartnerType", legacy: "/partner/partner-type", path: "register/partner/partner-type" },

  { name: "PartnerAccount", legacy: "/partner/account", path: "register/partner/account" },

  { name: "HospitalOrganization", legacy: "/partner/hospital/organization", path: "register/partner/hospital/organization" },
  { name: "HospitalFacilities", legacy: "/partner/hospital/facilities", path: "register/partner/hospital/facilities" },
  { name: "HospitalDocuments", legacy: "/partner/hospital/upload-documents", path: "register/partner/hospital/upload-documents" },
  { name: "HospitalReview", legacy: "/partner/hospital/review", path: "register/partner/hospital/review" },

  { name: "PharmacyOrganization", legacy: "/partner/pharmacy/organization", path: "register/partner/pharmacy/organization" },
  { name: "PharmacyServices", legacy: "/partner/pharmacy/services", path: "register/partner/pharmacy/services" },
  { name: "PharmacyDocuments", legacy: "/partner/pharmacy/upload-documents", path: "register/partner/pharmacy/upload-documents" },
  { name: "PharmacyReview", legacy: "/partner/pharmacy/review", path: "register/partner/pharmacy/review" },

  { name: "LabOrganization", legacy: "/partner/lab/organization", path: "register/partner/lab/organization" },
  { name: "LabServices", legacy: "/partner/lab/services", path: "register/partner/lab/services" },
  { name: "LabDocuments", legacy: "/partner/lab/upload-documents", path: "register/partner/lab/upload-documents" },
  { name: "LabReview", legacy: "/partner/lab/review", path: "register/partner/lab/review" },

  { name: "AmbulanceOrganization", legacy: "/partner/ambulance/organization", path: "register/partner/ambulance/organization" },
  { name: "AmbulanceFleet", legacy: "/partner/ambulance/fleet-details", path: "register/partner/ambulance/fleet-details" },
  { name: "AmbulanceDocuments", legacy: "/partner/ambulance/upload-documents", path: "register/partner/ambulance/upload-documents" },
  { name: "AmbulanceReview", legacy: "/partner/ambulance/review", path: "register/partner/ambulance/review" }
] as const;

export type RegistrationRouteName = (typeof REGISTRATION_TABLE)[number]["name"];

/** Auth-stack screens that are not part of the registration table. The old mobile-login path now opens email sign-in. */
export const EXTRA_LEGACY_PATHS = { "/login": "EmailSignIn" } as const;

export const LEGACY_PATH_TO_ROUTE: Record<string, string> = {
  ...Object.fromEntries(REGISTRATION_TABLE.map((row) => [row.legacy, row.name])),
  ...EXTRA_LEGACY_PATHS
};
