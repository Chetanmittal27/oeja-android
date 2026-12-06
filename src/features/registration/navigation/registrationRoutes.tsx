import type React from "react";
import { REGISTRATION_TABLE, type RegistrationRouteName } from "./registrationPaths";

import { CreateAccountScreen } from "../screens/account/CreateAccountScreen";
import { ForgotPasswordScreen } from "../screens/account/ForgotPasswordScreen";
import { EmailSignInScreen } from "../screens/account/EmailSignInScreen";
import { DoctorBasicInfoScreen } from "../screens/doctor/DoctorBasicInfoScreen";
import { DoctorProfessionalScreen } from "../screens/doctor/DoctorProfessionalScreen";
import { DoctorClinicScreen } from "../screens/doctor/DoctorClinicScreen";
import { DoctorDocumentsScreen } from "../screens/doctor/DoctorDocumentsScreen";
import { VolunteerSkillsScreen } from "../screens/volunteer/VolunteerSkillsScreen";
import { VolunteerIdentityScreen } from "../screens/volunteer/VolunteerIdentityScreen";
import { VolunteerReviewScreen } from "../screens/volunteer/VolunteerReviewScreen";
import { PartnerAccountScreen } from "../screens/partner/PartnerAccountScreen";
import { PartnerTypeScreen } from "../screens/partner/PartnerTypeScreen";
import { HospitalOrganizationScreen } from "../screens/partner/hospital/HospitalOrganizationScreen";
import { HospitalFacilitiesScreen } from "../screens/partner/hospital/HospitalFacilitiesScreen";
import { HospitalUploadDocumentsScreen } from "../screens/partner/hospital/HospitalUploadDocumentsScreen";
import { HospitalReviewScreen } from "../screens/partner/hospital/HospitalReviewScreen";
import { PharmacyOrganizationScreen } from "../screens/partner/pharmacy/PharmacyOrganizationScreen";
import { PharmacyServicesScreen } from "../screens/partner/pharmacy/PharmacyServicesScreen";
import { PharmacyUploadDocumentsScreen } from "../screens/partner/pharmacy/PharmacyUploadDocumentsScreen";
import { PharmacyReviewScreen } from "../screens/partner/pharmacy/PharmacyReviewScreen";
import { LabOrganizationScreen } from "../screens/partner/lab/LabOrganizationScreen";
import { LabServicesScreen } from "../screens/partner/lab/LabServicesScreen";
import { LabUploadDocumentsScreen } from "../screens/partner/lab/LabUploadDocumentsScreen";
import { LabReviewScreen } from "../screens/partner/lab/LabReviewScreen";
import { AmbulanceOrganizationScreen } from "../screens/partner/ambulance/AmbulanceOrganizationScreen";
import { AmbulanceFleetDetailsScreen } from "../screens/partner/ambulance/AmbulanceFleetDetailsScreen";
import { AmbulanceUploadDocumentsScreen } from "../screens/partner/ambulance/AmbulanceUploadDocumentsScreen";
import { AmbulanceReviewScreen } from "../screens/partner/ambulance/AmbulanceReviewScreen";

/** Typed as a full Record, so forgetting a screen from the table is a compile error. */
const components: Record<RegistrationRouteName, React.ComponentType<any>> = {
  CreateAccount: CreateAccountScreen,
  EmailSignIn: EmailSignInScreen,
  ForgotPassword: ForgotPasswordScreen,
  DoctorBasicInfo: DoctorBasicInfoScreen,
  DoctorProfessional: DoctorProfessionalScreen,
  DoctorClinic: DoctorClinicScreen,
  DoctorDocuments: DoctorDocumentsScreen,
  VolunteerSkills: VolunteerSkillsScreen,
  VolunteerIdentity: VolunteerIdentityScreen,
  VolunteerReview: VolunteerReviewScreen,
  PartnerType: PartnerTypeScreen,
  PartnerAccount: PartnerAccountScreen,
  HospitalOrganization: HospitalOrganizationScreen,
  HospitalFacilities: HospitalFacilitiesScreen,
  HospitalDocuments: HospitalUploadDocumentsScreen,
  HospitalReview: HospitalReviewScreen,
  PharmacyOrganization: PharmacyOrganizationScreen,
  PharmacyServices: PharmacyServicesScreen,
  PharmacyDocuments: PharmacyUploadDocumentsScreen,
  PharmacyReview: PharmacyReviewScreen,
  LabOrganization: LabOrganizationScreen,
  LabServices: LabServicesScreen,
  LabDocuments: LabUploadDocumentsScreen,
  LabReview: LabReviewScreen,
  AmbulanceOrganization: AmbulanceOrganizationScreen,
  AmbulanceFleet: AmbulanceFleetDetailsScreen,
  AmbulanceDocuments: AmbulanceUploadDocumentsScreen,
  AmbulanceReview: AmbulanceReviewScreen
};

export const REGISTRATION_ROUTES = REGISTRATION_TABLE.map((row) => ({
  name: row.name,
  path: row.path,
  component: components[row.name]
}));
