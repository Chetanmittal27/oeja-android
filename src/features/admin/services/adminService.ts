import { api } from "@/services/api/apiClient";
import { ApiError } from "@/services/api/apiError";

/**
 * Admin API, verified in the web backend (routes/admin.routes.js: `protect` + `authorizeRoles('Admin')`):
 *   GET  /admin/pending-approvals            partner applications waiting for a decision (Partner + populated user)
 *   PUT  /admin/approve-partner/:id          -> user status Approved
 *   PUT  /admin/reject-partner/:id           -> user status Rejected
 *   GET  /admin/pending-doctors              doctors with verificationStatus Pending
 *   GET  /admin/pending-doctors/:doctorId    one doctor with documents
 *   PUT  /admin/approve-doctor/:doctorId     { verificationNotes? }
 *   PUT  /admin/reject-doctor/:doctorId      { rejectionReason }  (required)
 *   GET  /admin/doctors/approved
 *   GET  /analytics/admin-stats              { totalUsers, totalAppointments, monthlyData[{ _id: month, count }] }
 * Responses are checked at runtime and reduced to the fields the screens show. Never log them: they hold personal data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const num = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

export interface AdminContact { firstName: string; lastName: string; email: string; phone: string }
export interface AdminDocument { label: string; url: string }

export interface PendingPartner {
  id: string;
  orgName: string;
  partnerType: string;
  licenseNumber: string;
  establishmentYear?: number;
  officialEmail: string;
  officialPhone: string;
  description: string;
  contactRole: string;
  contact: AdminContact;
  address: { street: string; city: string; state: string; zipCode: string; landmark: string };
  documents: AdminDocument[];
  drugLicenseNumber: string;
  registeredAt: string;
}

export interface AdminStats {
  totalUsers: number;
  totalAppointments: number;
  /** Appointments per calendar month (1-12), summed over all years by the server. */
  appointmentsByMonth: { month: number; count: number }[];
}

export interface DoctorRecord {
  id: string;
  contact: AdminContact;
  specialization: string;
  registrationNumber: string;
  experienceYears?: number;
  consultationFee?: number;
  clinicName: string;
  clinicAddress: string;
  qualifications: { degree: string; institution: string; yearCompleted?: number }[];
  documents: AdminDocument[];
  registeredAt: string;
}

const contactOf = (user: unknown): AdminContact => {
  const u = obj(user);
  return { firstName: str(u.firstName), lastName: str(u.lastName), email: str(u.email), phone: str(u.phone) };
};

/** Document links open in the browser, so only https links are ever kept. */
const documentOf = (label: string, entry: unknown): AdminDocument[] => {
  const url = str(obj(entry).url);
  return url.startsWith("https://") ? [{ label, url }] : [];
};

function badResponse(): never {
  throw new ApiError("unknown", "We received an unexpected response from the server. Please try again.");
}

function list(data: unknown): Raw[] {
  if (!Array.isArray(data)) badResponse();
  return data.map(obj);
}

function parsePartner(p: Raw): PendingPartner {
  const id = str(p._id);
  if (!id) badResponse();
  const docs = obj(p.registrationDocuments);
  const address = obj(p.address);
  return {
    id,
    orgName: str(p.clinicName),
    partnerType: str(p.partnerType),
    licenseNumber: str(p.licenseNumber),
    establishmentYear: num(p.establishmentYear),
    officialEmail: str(p.officialEmail),
    officialPhone: str(p.officialPhone),
    description: str(p.description),
    contactRole: str(p.contactRole),
    contact: contactOf(p.user),
    address: { street: str(address.street), city: str(address.city), state: str(address.state), zipCode: str(address.zipCode), landmark: str(address.landmark) },
    documents: [
      ...documentOf("Government ID Proof", docs.governmentIdProof),
      ...documentOf("Organization Registration Certificate", docs.medicalRegistrationCert)
    ],
    drugLicenseNumber: str(docs.drugLicenseNumber),
    registeredAt: str(p.createdAt)
  };
}

function parseStats(data: unknown): AdminStats {
  const d = obj(data);
  const totalUsers = num(d.totalUsers);
  const totalAppointments = num(d.totalAppointments);
  if (totalUsers === undefined || totalAppointments === undefined) badResponse();
  const rows = Array.isArray(d.monthlyData) ? d.monthlyData.map(obj) : [];
  const appointmentsByMonth = rows
    .map((r) => ({ month: num(r._id) ?? 0, count: num(r.count) ?? 0 }))
    .filter((r) => Number.isInteger(r.month) && r.month >= 1 && r.month <= 12 && r.count >= 0)
    .sort((a, b) => a.month - b.month);
  return { totalUsers, totalAppointments, appointmentsByMonth };
}

function parseDoctor(d: Raw): DoctorRecord {
  const id = str(d._id);
  if (!id) badResponse();
  const docs = obj(d.registrationDocuments);
  const qualifications = Array.isArray(d.qualifications) ? d.qualifications.map(obj) : [];
  return {
    id,
    contact: contactOf(d.user),
    specialization: str(d.specialization),
    registrationNumber: str(d.medicalRegistrationNumber),
    experienceYears: num(d.experienceYears),
    consultationFee: num(d.consultationFee),
    clinicName: str(d.clinicName),
    clinicAddress: str(d.clinicAddress),
    qualifications: qualifications.map((q) => ({ degree: str(q.degree), institution: str(q.institution), yearCompleted: num(q.yearCompleted) })),
    documents: [
      ...documentOf("Medical License", docs.medicalLicense),
      ...documentOf("Degree Certificate", docs.degreeCertificate),
      ...documentOf("Government ID Proof", docs.governmentIdProof)
    ],
    registeredAt: str(d.createdAt)
  };
}

const enc = encodeURIComponent;

export const adminService = {
  pendingPartners: async () => list(await api.get<unknown>("/admin/pending-approvals")).map(parsePartner),
  approvePartner: (id: string) => api.put<unknown>(`/admin/approve-partner/${enc(id)}`),
  rejectPartner: (id: string) => api.put<unknown>(`/admin/reject-partner/${enc(id)}`),

  pendingDoctors: async () => list(await api.get<unknown>("/admin/pending-doctors")).map(parseDoctor),
  approvedDoctors: async () => list(await api.get<unknown>("/admin/doctors/approved")).map(parseDoctor),
  approveDoctor: (id: string, verificationNotes?: string) =>
    api.put<unknown>(`/admin/approve-doctor/${enc(id)}`, { verificationNotes: verificationNotes?.trim() || "Approved by admin" }),
  rejectDoctor: (id: string, rejectionReason: string) =>
    api.put<unknown>(`/admin/reject-doctor/${enc(id)}`, { rejectionReason: rejectionReason.trim() }),

  stats: async () => parseStats(await api.get<unknown>("/analytics/admin-stats"))
};
