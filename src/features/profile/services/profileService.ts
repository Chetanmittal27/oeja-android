import { api } from "@/services/api/apiClient";

/**
 * Profile, family, plan and consent API, verified in the web backend (all `protect`, Patient role):
 *   GET    /patients/profile            { user{firstName,lastName,email,phone,gender}, oejaId, dateOfBirth, bloodGroup, medicalHistory,
 *                                         allergies[], emergencyContact{name,relationship,phone}, abhaNumber, abhaAddress, abhaVerified }
 *   PUT    /patients/profile            body { medicalHistory, bloodGroup, phone, gender } only; empty values keep the old value
 *   GET    /patients/family-access      { access: [ { _id, familyUser{firstName,lastName,email}, canBook, canTrack, canView, grantedAt } ] }
 *   POST   /patients/family-access      body { email, canBook, canTrack, canView } (at least one true). 201 { access } or 202 { message }
 *                                       (202 is returned whether or not the email matched, so the app cannot tell). Posting again updates the flags.
 *   DELETE /patients/family-access/:id  revoke
 *   GET    /vault/overview              { accessiblePatients: [ { _id, isSelf, name, email } ] }  (self + people who shared their Vault)
 *   GET    /vault/plans                 { hasPlan, status, daysRemaining, graceDaysRemaining, plan, usedBytes, storageLimitBytes,
 *                                         plans: [ { code, name, priceInr, billingPeriodDays, maxMembers, storageLimitBytes, features[] } ] }
 *   GET    /vault/consents              { consents: { vault_keep|abha_share: { granted, consentedAt, withdrawnAt, version, policy{titleEn,summaryEn} } } }
 *   POST   /vault/consents              body { purpose, granted } -> { consents }
 * Responses are checked at runtime and reduced to what the screens show. Never log them: they hold personal and health data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);
const fullName = (u: Raw) => `${str(u.firstName)} ${str(u.lastName)}`.trim();
const bad = (): never => { throw new Error("Unexpected response"); };
const time = (v: unknown): number | null => {
  const t = new Date(str(v)).getTime();
  return Number.isFinite(t) ? t : null;
};

export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

export interface FullProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  gender: string;
  age: number | null;
  oejaId: string;
  bloodGroup: string;
  medicalHistory: string;
  allergies: string[];
  emergencyContact: { name: string; relationship: string; phone: string } | null;
  abhaNumber: string;
  abhaAddress: string;
  abhaVerified: boolean;
}
export interface FamilyAccess { id: string; name: string; email: string; canBook: boolean; canTrack: boolean; canView: boolean; grantedAt: number | null }
export interface SharedWithMe { id: string; name: string; email: string }
export interface PlanInfo { code: string; name: string; priceInr: number; billingPeriodDays: number; maxMembers: number; storageLimitBytes: number; features: string[] }
export interface PlanStatus { hasPlan: boolean; status: string; daysRemaining: number; graceDaysRemaining: number; current: PlanInfo | null; usedBytes: number; storageLimitBytes: number; plans: PlanInfo[] }
export interface Consent { purpose: string; title: string; summary: string; granted: boolean; consentedAt: number | null; withdrawnAt: number | null; version: string }
export type ProfileEdit = Partial<{ medicalHistory: string; bloodGroup: string; phone: string; gender: string }>;
export interface AccessFlags { canBook: boolean; canTrack: boolean; canView: boolean }

function ageFrom(dob: unknown): number | null {
  const t = time(dob);
  if (t === null) return null;
  const years = Math.floor((Date.now() - t) / (365.25 * 24 * 3600 * 1000));
  return years >= 0 && years < 130 ? years : null;
}

function plan(p: Raw): PlanInfo {
  return {
    code: str(p.code),
    name: str(p.name),
    priceInr: num(p.priceInr),
    billingPeriodDays: num(p.billingPeriodDays),
    maxMembers: num(p.maxMembers),
    storageLimitBytes: num(p.storageLimitBytes),
    features: Array.isArray(p.features) ? p.features.map(str).filter(Boolean) : []
  };
}

export const profileService = {
  async profile(): Promise<FullProfile> {
    const data = obj(await api.get<unknown>("/patients/profile"));
    const user = obj(data.user);
    const name = fullName(user);
    if (!name) bad();
    const ec = obj(data.emergencyContact);
    const hasEc = !!(str(ec.name) || str(ec.phone));
    return {
      id: str(data._id),
      name,
      email: str(user.email),
      phone: str(user.phone),
      gender: str(user.gender),
      age: ageFrom(data.dateOfBirth),
      oejaId: str(data.oejaId),
      bloodGroup: str(data.bloodGroup),
      medicalHistory: str(data.medicalHistory),
      allergies: Array.isArray(data.allergies) ? data.allergies.map(str).filter(Boolean) : [],
      emergencyContact: hasEc ? { name: str(ec.name), relationship: str(ec.relationship), phone: str(ec.phone) } : null,
      abhaNumber: str(data.abhaNumber),
      abhaAddress: str(data.abhaAddress),
      abhaVerified: data.abhaVerified === true
    };
  },

  async updateProfile(edit: ProfileEdit): Promise<void> {
    await api.put("/patients/profile", edit);
  },

  async familyAccess(): Promise<FamilyAccess[]> {
    const data = obj(await api.get<unknown>("/patients/family-access"));
    return arr(data.access).map((a) => {
      const id = str(a._id);
      if (!id) bad();
      const u = obj(a.familyUser);
      return {
        id,
        name: fullName(u) || str(u.email) || "Family member",
        email: str(u.email),
        canBook: a.canBook === true,
        canTrack: a.canTrack === true,
        canView: a.canView === true,
        grantedAt: time(a.grantedAt)
      };
    });
  },

  /** Returns the server's message when it gave one (it answers 202 without saying whether the email matched). */
  async grantAccess(email: string, flags: AccessFlags): Promise<string> {
    const data = obj(await api.post<unknown>("/patients/family-access", { email: email.trim().toLowerCase(), ...flags }));
    return str(data.message);
  },

  async revokeAccess(accessId: string): Promise<void> {
    await api.delete(`/patients/family-access/${encodeURIComponent(accessId)}`);
  },

  /** People who shared their Vault with the signed-in patient (self excluded). */
  async sharedWithMe(): Promise<SharedWithMe[]> {
    const data = obj(await api.get<unknown>("/vault/overview"));
    return arr(data.accessiblePatients)
      .filter((p) => p.isSelf !== true && str(p._id))
      .map((p) => ({ id: str(p._id), name: str(p.name) || "Family member", email: str(p.email) }));
  },

  async plans(): Promise<PlanStatus> {
    const d = obj(await api.get<unknown>("/vault/plans"));
    const current = d.plan && typeof d.plan === "object" ? plan(obj(d.plan)) : null;
    return {
      hasPlan: d.hasPlan === true,
      status: str(d.status),
      daysRemaining: num(d.daysRemaining),
      graceDaysRemaining: num(d.graceDaysRemaining),
      current: current && current.name ? current : null,
      usedBytes: num(d.usedBytes),
      storageLimitBytes: num(d.storageLimitBytes),
      plans: arr(d.plans).map(plan).filter((p) => p.code && p.name)
    };
  },

  async consents(): Promise<Consent[]> {
    const data = obj(await api.get<unknown>("/vault/consents"));
    return parseConsents(data.consents);
  },

  async setConsent(purpose: string, granted: boolean): Promise<Consent[]> {
    const data = obj(await api.post<unknown>("/vault/consents", { purpose, granted }));
    return parseConsents(data.consents);
  }
};

function parseConsents(v: unknown): Consent[] {
  return Object.values(obj(v))
    .map(obj)
    .map((c) => {
      const policy = obj(c.policy);
      const purpose = str(c.purpose);
      if (!purpose) bad();
      return {
        purpose,
        title: str(policy.titleEn).replace(/\s*\([a-z_]+\)\s*$/, "") || purpose,
        summary: str(policy.summaryEn),
        granted: c.granted === true,
        consentedAt: time(c.consentedAt),
        withdrawnAt: time(c.withdrawnAt),
        version: str(c.version)
      };
    });
}
