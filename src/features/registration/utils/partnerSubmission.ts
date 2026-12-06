import type { PartnerFormData, PartnerType } from "../context/PartnerRegistrationContext";
import {
  fitsPasswordBytes, isValidAddress, isValidEmail, isValidLicenseNumber, isValidOrgMobile, isValidOrgName,
  isValidPassword, isValidPersonName, PASSWORD_MAX_LENGTH
} from "./registrationValidation";

/** The documents each type's upload step asks for (keys match the upload screens). */
export const REQUIRED_PARTNER_DOCUMENTS: Record<PartnerType, string[]> = {
  hospital: ["registrationLicense", "gstCertificate", "ownerId"],
  lab: ["labRegistration", "gstCertificate", "ownerId"],
  pharmacy: ["drugLicense", "gstCertificate", "ownerId"],
  ambulance: ["vehicleRegistration", "serviceLicense", "driverLicenseId"]
};

/**
 * Final check of everything sent to POST /auth/register-partner, run right before submitting. Each step already
 * validates its own fields; this catches a step that was skipped (for example a web deep link to the review page).
 * Returns the first problem as a message, or null when the form is complete.
 */
export function partnerSubmissionProblem(data: PartnerFormData): string | null {
  if (!data.partnerType || !(data.partnerType in REQUIRED_PARTNER_DOCUMENTS)) return "Choose your organization type before submitting.";
  const org = data.organization;
  if (!isValidOrgName(org.name)) return "Organization details: enter a valid organization name.";
  if (!isValidLicenseNumber(org.licenseNumber)) return "Organization details: enter a valid licence or registration number.";
  if (!isValidAddress(org.address)) return "Organization details: enter the official address.";
  if (!isValidOrgMobile(org.phone)) return "Organization details: enter a valid 10-digit mobile number.";
  if (!isValidEmail(org.email)) return "Organization details: enter a valid email address.";
  const missing = REQUIRED_PARTNER_DOCUMENTS[data.partnerType].some((key) => !data.documents[key]);
  if (missing) return "Upload documents: please upload all the required documents.";
  if (!isValidPersonName(data.contactFullName)) return "Your account: enter the contact person's name.";
  if (data.contactRole !== "Owner" && data.contactRole !== "Manager") return "Your account: choose your role.";
  if (data.password.length > PASSWORD_MAX_LENGTH || !fitsPasswordBytes(data.password) || !isValidPassword(data.password)) {
    return "Your account: choose a password that meets all the requirements.";
  }
  return null;
}
