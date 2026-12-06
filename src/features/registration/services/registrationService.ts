import { Platform } from "react-native";
import { logger } from "@/security/logger";
import { api } from "@/services/api/apiClient";
import { toApiError } from "@/services/api/apiError";
import { normalizeIndianMobile } from "../utils/registrationValidation";
import type { VolunteerFormData } from "../context/VolunteerRegistrationContext";
import type { PartnerFormData } from "../context/PartnerRegistrationContext";
import { partnerSubmissionProblem } from "../utils/partnerSubmission";

/**
 * Registration submit layer: the ONE place to connect the existing MERN backend.
 *
 * Patient registration is sent to the backend (verified in the web backend):
 *   POST {API}/api/auth/register  { firstName, lastName, email, password(min 8), phone(10 digits),
 *                                   role: "Patient", dateOfBirth?(ISO), gender? }  ->  201
 *   400 "User already exists", or 400 "Validation failed" with errors [{ field, message }].
 *   The 201 body also holds login tokens; they are deliberately ignored: the person signs in afterwards.
 * Doctor registration is sent to the backend too: POST /api/auth/register-doctor (multipart, 201, status Pending).
 * Partner: POST /api/auth/register-partner (multipart, 201, status Pending).
 * Volunteer: POST /api/auth/register with role "Volunteer" (account + skill tags only).
 *
 * Rules to keep when wiring it up:
 *  - never log the payload (it holds a password and identity documents);
 *  - send over https only (env.apiBaseUrl already enforces this);
 *  - do not keep the password in app state after a successful submit.
 */
export type RegistrationKind = "patient" | "doctor" | "partner" | "volunteer";
export interface RegistrationResult { success: boolean; message: string }

/** "dd-mm-yyyy" (what the form holds) -> "yyyy-mm-dd" (what the backend accepts), or undefined. */
function isoDate(dob: unknown): string | undefined {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(typeof dob === "string" ? dob.trim() : "");
  return m ? `${m[3]}-${m[2]}-${m[1]}` : undefined;
}

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

/** Only the fields the backend accepts, in its names. Nothing else from the form is sent. */
function patientBody(form: Record<string, unknown>) {
  return {
    firstName: text(form.firstName),
    lastName: text(form.lastName),
    email: text(form.email).toLowerCase(),
    password: typeof form.password === "string" ? form.password : "",
    phone: text(form.phone).replace(/\D/g, ""),
    role: "Patient",
    dateOfBirth: isoDate(form.dob),
    gender: text(form.gender) || undefined
  };
}

/** Readable text for a failed registration: server field messages first (e.g. "Phone number must be 10 digits"). */
function registrationMessage(error: ReturnType<typeof toApiError>): string {
  const fields = error.fieldErrors ? Object.values(error.fieldErrors) : [];
  return fields.length ? fields.join("\n") : error.message;
}

const MIME_BY_EXTENSION: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png" };
/**
 * The server accepts exactly application/pdf, image/jpeg and image/png, checks that the file extension matches that type,
 * and refuses names containing "&" or control characters. Pickers often report other types (image/jpg, an empty type,
 * octet-stream), so the type comes from the extension, and the name is cleaned before it is sent.
 */
const documentType = (doc: { name: string; mimeType?: string }) =>
  MIME_BY_EXTENSION[doc.name.split(".").pop()?.toLowerCase() ?? ""] ?? doc.mimeType ?? "application/octet-stream";
// eslint-disable-next-line no-control-regex
const safeFileName = (name: string) => name.replace(/[&\u0000-\u001f\u007f]/g, "_").slice(-120) || "document";

/**
 * Adds a picked document to the form. React Native sends a `{ uri, name, type }` object as a file part, but a browser
 * would turn that object into the text "[object Object]" and upload no file at all, so on web the file is read into a
 * real Blob first.
 */
async function appendFile(data: FormData, partName: string, doc: { uri: string; name: string; mimeType?: string }) {
  const type = documentType(doc);
  if (Platform.OS === "web") {
    const blob = await (await fetch(doc.uri)).blob();
    data.append(partName, new Blob([blob], { type }), safeFileName(doc.name));
    return;
  }
  data.append(partName, { uri: doc.uri, name: safeFileName(doc.name), type } as unknown as Blob); // React Native file part
}

/**
 * POST /auth/register-doctor is multipart: text fields (qualifications and availability as JSON strings) plus
 * three files named medicalLicense, degreeCertificate and governmentIdProof. The form only has day names for
 * availability, so each selected day gets the backend's default 09:00-17:00 hours.
 */
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
async function doctorFormData(form: Record<string, unknown>): Promise<FormData> {
  const data = new FormData();
  const field = (name: string, value: string) => data.append(name, value);
  field("firstName", text(form.firstName));
  field("lastName", text(form.lastName));
  field("email", text(form.email).toLowerCase());
  field("phone", text(form.phone).replace(/\D/g, ""));
  field("password", typeof form.password === "string" ? form.password : "");
  field("specialization", text(form.specialization));
  field("medicalRegistrationNumber", text(form.registrationNumber));
  field("experienceYears", text(form.yearsOfExperience));
  field("clinicName", text(form.clinicName));
  field("clinicAddress", text(form.clinicAddress));
  field("consultationFee", text(form.consultationFee));

  const qualifications = Array.isArray(form.qualifications) ? form.qualifications : [];
  field("qualifications", JSON.stringify(qualifications.map((q: { degree?: string; institution?: string; year?: string }) => ({
    degree: text(q.degree), institution: text(q.institution), yearCompleted: Number.parseInt(text(q.year), 10)
  }))));

  const chosen = new Set(Array.isArray(form.availability) ? form.availability : []);
  field("availability", JSON.stringify(DAYS.map((day) => ({ day, isAvailable: chosen.has(day), startTime: "09:00", endTime: "17:00" }))));

  const documents = (form.documents ?? {}) as Record<string, { uri: string; name: string; mimeType?: string } | null>;
  const files: [string, string][] = [["medicalLicense", "medicalLicense"], ["degreeCertificate", "degreeCertificate"], ["governmentId", "governmentIdProof"]];
  for (const [key, partName] of files) {
    const doc = documents[key];
    if (doc) await appendFile(data, partName, doc);
  }
  return data;
}

/** App partner type -> backend `partnerType` enum (Hospital, Clinic, Pharmacy, Lab, Ambulance, Chemist). */
function backendPartnerType(form: Record<string, unknown>): string {
  switch (form.partnerType) {
    case "pharmacy": return "Pharmacy";
    case "lab": return "Lab";
    case "ambulance": return "Ambulance";
    default: return form.facilityType === "Clinic" ? "Clinic" : "Hospital"; // "Multi-specialty" is a hospital
  }
}

/**
 * POST /auth/register-partner is multipart: contact + organization text fields and exactly two files,
 * governmentIdProof (the owner / driver ID) and medicalRegistrationCert (the licence or registration certificate).
 * The login is created from `contactEmail`, so the organization email entered in the form is used for it.
 * Other answers in the wizard (facilities, beds, vehicles, hours, GST) have no field in the backend and are not sent.
 */
const GOV_ID_KEYS = ["ownerId", "driverLicenseId"];
const REGISTRATION_KEYS = ["registrationLicense", "labRegistration", "drugLicense", "serviceLicense"];
async function partnerFormData(form: Record<string, unknown>): Promise<FormData> {
  const org = (form.organization ?? {}) as Record<string, unknown>;
  const data = new FormData();
  const field = (name: string, value: string) => data.append(name, value);
  field("contactFullName", text(form.contactFullName));
  if (form.contactRole === "Owner" || form.contactRole === "Manager") field("contactRole", form.contactRole);
  field("contactEmail", text(org.email).toLowerCase());
  field("contactPhone", normalizeIndianMobile(text(org.phone)));
  field("password", typeof form.password === "string" ? form.password : "");
  field("orgName", text(org.name));
  field("partnerType", backendPartnerType(form));
  field("registrationNumber", text(org.licenseNumber));
  field("address", text(org.address));
  field("officialPhone", normalizeIndianMobile(text(org.phone)));
  field("officialEmail", text(org.email).toLowerCase());

  const documents = (form.documents ?? {}) as Record<string, { uri: string; name: string; mimeType?: string } | null>;
  const pick = (keys: string[]) => keys.map((k) => documents[k]).find(Boolean);
  const parts: [string, { uri: string; name: string; mimeType?: string } | null | undefined][] = [
    ["governmentIdProof", pick(GOV_ID_KEYS)],
    ["medicalRegistrationCert", pick(REGISTRATION_KEYS)]
  ];
  for (const [partName, doc] of parts) {
    if (doc) await appendFile(data, partName, doc);
  }
  return data;
}

async function send(kind: RegistrationKind, payload: unknown): Promise<RegistrationResult> {
  if (kind === "partner") {
    try {
      await api.upload("/auth/register-partner", await partnerFormData(payload as Record<string, unknown>));
      return { success: true, message: "Registration received." };
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("Partner registration failed", { kind: apiError.kind, status: apiError.status });
      return { success: false, message: registrationMessage(apiError) };
    }
  }

  if (kind === "volunteer") {
    // POST /auth/register with role "Volunteer" (the same route as patients). The backend stores the account and
    // skill tags only; availability, location, ID documents and selfie have nowhere to go yet and are not sent.
    const v = payload as VolunteerFormData;
    try {
      await api.post("/auth/register", {
        firstName: text(v.firstName),
        lastName: text(v.lastName),
        email: text(v.email).toLowerCase(),
        password: v.password,
        phone: text(v.phone).replace(/\D/g, ""),
        role: "Volunteer",
        skillTags: (v.skills ?? []).map((s) => text(s)).filter(Boolean)
      });
      return { success: true, message: "Registration received." };
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("Volunteer registration failed", { kind: apiError.kind, status: apiError.status });
      return { success: false, message: registrationMessage(apiError) };
    }
  }

  if (kind === "doctor") {
    try {
      await api.upload("/auth/register-doctor", await doctorFormData(payload as Record<string, unknown>));
      return { success: true, message: "Registration received." };
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("Doctor registration failed", { kind: apiError.kind, status: apiError.status });
      return { success: false, message: registrationMessage(apiError) };
    }
  }

  if (kind === "patient") {
    try {
      await api.post("/auth/register", patientBody(payload as Record<string, unknown>));
      return { success: true, message: "Registration received." };
    } catch (error) {
      const apiError = toApiError(error);
      logger.warn("Patient registration failed", { kind: apiError.kind, status: apiError.status });
      return { success: false, message: registrationMessage(apiError) };
    }
  }

  return { success: false, message: "This registration type isn't available." };
}

export const registrationService = {
  registerPatient: (payload: Record<string, unknown>) => send("patient", payload),
  registerDoctor: (payload: Record<string, unknown>) => send("doctor", payload),
  registerPartner: async (payload: PartnerFormData): Promise<RegistrationResult> => {
    const problem = partnerSubmissionProblem(payload);
    if (problem) return { success: false, message: problem };
    return send("partner", payload);
  },
  registerVolunteer: (payload: VolunteerFormData) => send("volunteer", payload)
};
