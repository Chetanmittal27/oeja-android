import type React from "react";
import { REGISTRATION_TABLE, type RegistrationRouteName } from "./registrationPaths";

import { CreateAccountScreen } from "../screens/account/CreateAccountScreen";
import { EmailSignInScreen } from "../screens/account/EmailSignInScreen";
import { DoctorBasicInfoScreen } from "../screens/doctor/DoctorBasicInfoScreen";
import { DoctorProfessionalScreen } from "../screens/doctor/DoctorProfessionalScreen";
import { DoctorClinicScreen } from "../screens/doctor/DoctorClinicScreen";
import { DoctorDocumentsScreen } from "../screens/doctor/DoctorDocumentsScreen";
import { VolunteerSkillsScreen } from "../screens/volunteer/VolunteerSkillsScreen";
import { VolunteerIdentityScreen } from "../screens/volunteer/VolunteerIdentityScreen";
import { VolunteerReviewScreen } from "../screens/volunteer/VolunteerReviewScreen";
import { PartnerTypeScreen } from "../screens/partner/PartnerTypeScreen";
import { HospitalOrganizationScreen } from "../screens/partner/hospital/HospitalOrganizationScreen";
import { HospitalFacilitiesScreen } from "../screens/partner/hospital/HospitalFacilitiesScreen";
import { HospitalUploadDocumentsScreen } from "../screens/partner/hospital/HospitalUploadDocumentsScreen";
import { HospitalReviewScreen } from "../screens/partner/hospital/HospitalReviewScreen";

/** Typed as a full Record, so forgetting a screen from the table is a compile error. */
const components: Record<RegistrationRouteName, React.ComponentType<any>> = {
  CreateAccount: CreateAccountScreen,
  EmailSignIn: EmailSignInScreen,
  DoctorBasicInfo: DoctorBasicInfoScreen,
  DoctorProfessional: DoctorProfessionalScreen,
  DoctorClinic: DoctorClinicScreen,
  DoctorDocuments: DoctorDocumentsScreen,
  VolunteerSkills: VolunteerSkillsScreen,
  VolunteerIdentity: VolunteerIdentityScreen,
  VolunteerReview: VolunteerReviewScreen,
  PartnerType: PartnerTypeScreen,
  HospitalOrganization: HospitalOrganizationScreen,
  HospitalFacilities: HospitalFacilitiesScreen,
  HospitalDocuments: HospitalUploadDocumentsScreen,
  HospitalReview: HospitalReviewScreen
};

export const REGISTRATION_ROUTES = REGISTRATION_TABLE.map((row) => ({
  name: row.name,
  path: row.path,
  component: components[row.name]
}));
