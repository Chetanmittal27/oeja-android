import { api } from "@/services/api/apiClient";
import { Platform } from "react-native";
import { File } from "expo-file-system";
import { fetch as expoFetch } from "expo/fetch";
import { ApiError } from "@/services/api/apiError";
import { savePatientDownload } from "@/services/api/savePatientDownload";
import type { AbdmStatus, VaultAccess, VaultAccessItem, VaultOverview, VaultRecord, VaultRecordType } from "@/features/vault/types/vaultTypes";

/**
 * Vault API, verified in the web backend (all `protect`, Patient role):
 *   GET    /vault/overview                       { patient{abhaNumber,abhaAddress,abhaVerified,abhaVerifiedAt}, counts{byType,bySource}, accessiblePatients[{_id,isSelf,name}], plan, consents }
 *   GET    /vault/records?patientId=&type=&q=    { records: [ { _id, title, notes, type, source, mimeType, fileSize, extractedValues, abhaSync{status}, createdAt } ] }  newest first
 *   GET    /vault/records/:id/download?inline=true&patientId=   { downloadUrl, expiresIn }  (5 minute signed link)
 *   GET    /vault/access-requests                { requests: [pending grants], grants: [other grants] }  grant: { _id, doctor{specialization,hospitalName,user{firstName,lastName}}, scope[], requestedDays, reason, status, expiresAt }
 *   PUT    /vault/access-requests/:id            body { decision: "approve" | "deny" }
 *   DELETE /vault/access-grants/:id              revoke an active grant
 *   GET    /abdm/status                          { abha{linked,abhaNumber,abhaAddress,verifiedAt,abhaShareConsented,autoShareTypes}, careContexts[] }
 * Responses are checked at runtime and reduced to what the screens show. Never log them: they hold personal and health data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const bad = (): never => { throw new Error("Unexpected response"); };
const time = (v: unknown): number | null => {
  if (!v) return null;
  const t = new Date(str(v)).getTime();
  return Number.isFinite(t) ? t : null;
};
const TYPES: VaultRecordType[] = ["Report", "Prescription", "Lab", "Discharge", "Bill", "Photo"];
const clean = (...parts: string[]) => parts.filter(Boolean).join(" · ");

function values(v: unknown): { name: string; value: string }[] {
  return Object.entries(obj(v))
    .filter(([, x]) => (typeof x === "string" && x.trim()) || typeof x === "number")
    .slice(0, 30)
    .map(([k, x]) => ({ name: k.replace(/[_-]+/g, " ").replace(/\b\w/, (c) => c.toUpperCase()), value: str(x) }));
}

function access(a: Raw): VaultAccessItem {
  const id = str(a._id);
  if (!id) bad();
  const doctor = obj(a.doctor);
  const user = obj(doctor.user);
  const name = `${str(user.firstName)} ${str(user.lastName)}`.trim();
  return {
    id,
    doctorName: name ? `Dr ${name.replace(/^dr\.?\s+/i, "")}` : "A doctor",
    detail: clean(str(doctor.specialization), str(doctor.hospitalName)),
    scope: Array.isArray(a.scope) ? a.scope.map(str).filter(Boolean) : [],
    requestedDays: typeof a.requestedDays === "number" ? a.requestedDays : 0,
    reason: str(a.reason),
    status: str(a.status),
    expiresAt: time(a.expiresAt)
  };
}

export const vaultService = {
  async overview(): Promise<VaultOverview> {
    const data = obj(await api.get<unknown>("/vault/overview"));
    const patient = obj(data.patient);
    const members = arr(data.accessiblePatients)
      .map((p) => ({ id: str(p._id), name: str(p.name) || "Family member", isSelf: p.isSelf === true }))
      .filter((m) => m.id)
      .sort((a, b) => Number(b.isSelf) - Number(a.isSelf));
    const countsByType: Record<string, number> = {};
    let total = 0;
    for (const [k, n] of Object.entries(obj(obj(data.counts).byType))) {
      if (typeof n === "number" && n > 0) { countsByType[k] = n; total += n; }
    }
    return {
      members,
      countsByType,
      totalOwnRecords: total,
      abha: { number: str(patient.abhaNumber), address: str(patient.abhaAddress), verified: patient.abhaVerified === true, verifiedAt: time(patient.abhaVerifiedAt) }
    };
  },

  async records(patientId?: string): Promise<VaultRecord[]> {
    const data = obj(await api.get<unknown>("/vault/records", patientId ? { params: { patientId } } : undefined));
    return arr(data.records).map((r) => {
      const id = str(r._id);
      if (!id) bad();
      const type = TYPES.find((t) => t === str(r.type)) ?? "Other";
      return {
        id,
        title: str(r.title) || "Untitled record",
        type,
        source: str(r.source),
        notes: str(r.notes),
        tags: Array.isArray(r.tags) ? r.tags.map(str).filter(Boolean) : [],
        ocrStatus: str(r.ocrStatus),
        mimeType: str(r.mimeType),
        fileSize: typeof r.fileSize === "number" ? r.fileSize : null,
        createdAt: time(r.createdAt),
        abhaStatus: str(obj(r.abhaSync).status),
        values: values(r.extractedValues)
      };
    });
  },

  /** Short-lived signed link to the file. Only https links are returned. */
  async fileUrl(id: string, patientId?: string): Promise<string> {
    const data = obj(await api.get<unknown>(`/vault/records/${encodeURIComponent(id)}/download`, { params: { inline: "true", ...(patientId ? { patientId } : {}) } }));
    const url = str(data.downloadUrl);
    if (!/^https:\/\//i.test(url)) throw new Error("No secure link");
    return url;
  },

  async uploadRecord(file: { uri: string; name: string; mimeType?: string }, details: { type: VaultRecordType; title: string; notes: string; tags: string[] }): Promise<void> {
    const extension = file.name.split(".").pop()?.toLowerCase();
    const contentType = extension === "pdf" ? "application/pdf" : extension === "png" ? "image/png"
      : extension === "jpg" || extension === "jpeg" ? "image/jpeg" : file.mimeType ?? "";
    if (!["application/pdf", "image/jpeg", "image/png"].includes(contentType)) throw new ApiError("validation", "Choose a PDF, JPEG, or PNG.");
    const body = Platform.OS === "web" ? await (await fetch(file.uri)).blob() : new File(file.uri);
    if (!body.size || body.size > 15 * 1024 * 1024) throw new ApiError("validation", "Choose a file up to 15 MiB.");
    const intent = await api.post<{ uploadUrl: string; intentId: string }>("/vault/records/upload-url", { contentType, fileSize: body.size });
    if (!/^https:\/\//i.test(intent.uploadUrl)) throw new Error("No secure upload URL");
    const uploaded = await expoFetch(intent.uploadUrl, { method: "PUT", headers: { "Content-Type": contentType }, body });
    if (!uploaded.ok) throw new Error("File upload failed");
    await api.post("/vault/records", { intentId: intent.intentId, ...details });
  },

  async deleteRecord(id: string): Promise<void> {
    await api.delete(`/vault/records/${encodeURIComponent(id)}`);
  },

  async requestOcr(id: string): Promise<void> {
    await api.post(`/vault/records/${encodeURIComponent(id)}/ocr`);
  },

  exportZip(patientId?: string): Promise<boolean> {
    return savePatientDownload("/vault/export", `oeja-vault-${Date.now()}.zip`, "application/zip", patientId ? { patientId } : undefined);
  },

  async access(): Promise<VaultAccess> {
    const data = obj(await api.get<unknown>("/vault/access-requests"));
    return { requests: arr(data.requests).map(access), grants: arr(data.grants).map(access) };
  },

  async respondAccess(id: string, payload: { decision: "approve" | "deny"; scope?: string[]; days?: number }): Promise<void> {
    await api.put(`/vault/access-requests/${encodeURIComponent(id)}`, payload);
  },

  async revokeAccess(id: string): Promise<void> {
    await api.delete(`/vault/access-grants/${encodeURIComponent(id)}`);
  },

  async abdmStatus(): Promise<AbdmStatus> {
    const data = obj(await api.get<unknown>("/abdm/status"));
    const abha = obj(data.abha);
    return {
      linked: abha.linked === true && abha.linkMode !== "mock" && abha.linkMode !== "sandbox",
      number: str(abha.abhaNumber),
      address: str(abha.abhaAddress),
      verifiedAt: time(abha.verifiedAt),
      shareConsented: abha.abhaShareConsented === true,
      autoShareTypes: Array.isArray(abha.autoShareTypes) ? abha.autoShareTypes.map(str).filter(Boolean) : [],
      careContexts: Array.isArray(data.careContexts) ? data.careContexts.length : 0
    };
  }
};
