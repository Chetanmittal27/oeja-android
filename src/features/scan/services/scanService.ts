import { api } from "@/services/api/apiClient";
import type {
  CaseStage, PickedScanFile, ScanBootstrap, ScanCase, ScanCaseDetail, ScanReportData, ScanStep, ScanType
} from "@/features/scan/types/scanTypes";
import { SCAN_MODALITY } from "@/features/scan/types/scanTypes";
import { isReportPdf } from "@/features/scan/validation/scanValidation";

/**
 * OejaScan API, verified in the web backend (routes/scan.routes.js, controllers/scan.controller.js; all `protect`):
 *   GET  /scan/bootstrap                 { config{ pricingInr{CR,DX,CT,MR,urgentSurchargeInr,paidVaultAnnualInr}, acceptedModalities, normalSlaMinutes }, bookableFamily[{ accessId, fullName }] }
 *   GET  /scan/cases                     { cases: [ { _id, caseNo, status, reason, actingFor, quote, turnaroundTier, urgent, dueAt, createdAt } ] } newest first, own + tracked family
 *   GET  /scan/cases/:id                 { case, items[], consents[], opsTasks[] }
 *   GET  /scan/cases/:id/report          { case, report{ findings, impression, recommendations, reviewerName, signedAt, summaryEnglish, pdfUrl, ... } }  403 until signed
 *   POST /scan/cases                     body { reason, expectedModality, familyAccessId?, consents{ second_opinion, research, abha_link, paid_vault } } -> { case, redFlagAlert, paymentHoldOrder }
 *   POST /scan/cases/:id/upload          multipart `files` (max 30, 100 MB each) + itemRole (scan_dicom | centre_report)
 * Not wired: POST /scan/cases/:id/payment-hold needs a Razorpay payment id and the app has no payment SDK, so no payment is taken.
 * Responses are checked at runtime and reduced to what the screens show. Never log them: they hold personal and health data.
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const bad = (): never => { throw new Error("Unexpected response"); };
const time = (v: unknown): number | null => {
  const s = str(v);
  if (!s) return null;
  const t = new Date(s).getTime();
  return Number.isFinite(t) ? t : null;
};
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Position of a backend status in the 5-step journey (0 = just started). */
const RANK: Record<string, number> = {
  started: 0, created: 0, uploading: 0,
  uploaded: 1, ops_download_pending: 1,
  consented: 2, detected: 2, preparing: 2, paid: 2, quoted: 2,
  checked: 3, ready: 3, ai_running: 3, ai_done: 3,
  queued: 4,
  reading: 5, in_review: 5, clinical_lead_review: 5,
  signed: 6, delivered: 6
};
const LABEL: Record<string, string> = {
  started: "Started", created: "Started", uploading: "Uploading", uploaded: "Files received", ops_download_pending: "Fetching files",
  consented: "Consent recorded", checked: "Checked", queued: "In queue", reading: "Reading", in_review: "Reading",
  clinical_lead_review: "Second check", signed: "Ready", delivered: "Ready", mismatch_paused: "Action needed",
  needs_more: "More needed", rejected: "Rejected", refunded: "Refunded", expired: "Expired", unroutable: "Not accepted",
  prep_failed: "Check failed"
};
const CLOSED = new Set(["rejected", "refunded", "expired", "unroutable"]);

const stageOf = (status: string): CaseStage => (RANK[status] === 6 ? "ready" : CLOSED.has(status) ? "closed" : "in_progress");
const labelOf = (status: string) => LABEL[status] ?? "In progress";

function parseCase(c: Raw): ScanCase {
  const id = str(c._id);
  const caseNo = str(c.caseNo);
  if (!id || !caseNo) bad();
  const status = str(c.status);
  const acting = obj(c.actingFor);
  const other = acting.isActingForOther === true;
  const member = other ? str(acting.patientName) || "Family member" : "You";
  const quote = obj(c.quote);
  return {
    id, caseNo,
    title: str(quote.serviceName) || "Scan review",
    member,
    status,
    stage: stageOf(status),
    label: labelOf(status),
    detail: str(c.reason),
    dueAt: time(c.dueAt),
    createdAt: time(c.createdAt),
    urgent: c.urgent === true
  };
}

const STEP_DEFS: { title: string; at: number; done: string; wait: string }[] = [
  { title: "Files received", at: 1, done: "Your files are stored securely", wait: "Waiting for your files" },
  { title: "Consent recorded", at: 2, done: "Your consent was recorded", wait: "Waiting for your consent" },
  { title: "Safety and quality check", at: 3, done: "Personal details removed", wait: "Runs after consent" },
  { title: "Radiologist reading", at: 5, done: "A radiologist is reading", wait: "Waiting for a radiologist" },
  { title: "Report signed", at: 6, done: "Signed report is ready", wait: "Delivered when signed" }
];

function buildSteps(status: string): { steps: ScanStep[]; progress: number } {
  const rank = RANK[status] ?? 0;
  const doneCount = STEP_DEFS.filter((s) => rank >= s.at).length;
  const steps = STEP_DEFS.map((s, i): ScanStep => {
    if (rank >= s.at) return { title: s.title, sub: s.done, state: "done" };
    if (i === doneCount) return { title: s.title, sub: s.wait, state: "active" };
    return { title: s.title, sub: s.wait, state: "todo" };
  });
  return { steps, progress: Math.round((doneCount / STEP_DEFS.length) * 100) };
}

function statusNote(status: string, c: Raw): string {
  if (status === "mismatch_paused") return "We found a mismatch in the personal details on your scan. Please confirm on the Oeja website to continue.";
  if (status === "needs_more") return str(obj(c.needsMoreDetails).message) || "The radiologist needs more images. Please add them on the Oeja website.";
  if (status === "rejected") return str(c.rejectionReason) || "This case could not be accepted.";
  if (status === "refunded") return "This case was refunded.";
  if (status === "clinical_lead_review") return "A senior radiologist is double-checking the report before release.";
  if (status === "prep_failed") return str(c.prepFailureReason) || "We could not prepare these files. Please upload them again.";
  return "";
}

export const scanService = {
  async bootstrap(): Promise<ScanBootstrap> {
    const data = obj(await api.get<unknown>("/scan/bootstrap"));
    const config = obj(data.config);
    const pricing = obj(config.pricingInr);
    const accepted = Array.isArray(config.acceptedModalities) ? config.acceptedModalities.map(str) : [];
    if (!Object.keys(pricing).length) bad();
    const priceFor = (codes: string[]): number | undefined => {
      const code = codes.find((k) => accepted.includes(k));
      return code ? num(pricing[code]) ?? undefined : undefined;
    };
    const prices: ScanBootstrap["prices"] = {};
    (["X-ray", "CT scan", "MRI"] as ScanType[]).forEach((t) => {
      const p = priceFor(t === "X-ray" ? ["CR", "DX"] : [SCAN_MODALITY[t]]);
      if (p !== undefined) prices[t] = p;
    });
    const sla = num(config.normalSlaMinutes);
    return {
      prices,
      vaultAddOn: num(pricing.paidVaultAnnualInr) ?? 0,
      urgentSurcharge: num(pricing.urgentSurchargeInr) ?? 0,
      normalHours: sla ? Math.round(sla / 60) : null,
      members: arr(data.bookableFamily)
        .map((m) => ({ accessId: str(m.accessId), name: str(m.fullName) || "Family member" }))
        .filter((m) => m.accessId)
    };
  },

  async cases(): Promise<ScanCase[]> {
    const data = obj(await api.get<unknown>("/scan/cases"));
    if (!Array.isArray(data.cases)) bad();
    return arr(data.cases).map(parseCase);
  },

  async caseDetail(id: string): Promise<ScanCaseDetail> {
    const data = obj(await api.get<unknown>(`/scan/cases/${encodeURIComponent(id)}`));
    const c = obj(data.case);
    const base = parseCase(c);
    const { steps, progress } = buildSteps(base.status);
    return { ...base, steps, progress, note: statusNote(base.status, c), fileCount: arr(data.items).length };
  },

  async report(id: string): Promise<ScanReportData> {
    const data = obj(await api.get<unknown>(`/scan/cases/${encodeURIComponent(id)}/report`));
    const r = obj(data.report);
    const c = obj(data.case);
    const findings = str(r.findings);
    const impression = str(r.impression);
    if (!findings && !impression) bad();
    const qual = str(r.reviewerQualification);
    return {
      caseId: str(c._id) || id,
      caseNo: str(c.caseNo),
      summary: str(r.summaryEnglish),
      summaryHindi: str(r.summaryHindi),
      clinicalHistory: str(r.clinicalHistory),
      technique: str(r.technique),
      findings,
      impression,
      recommendations: str(r.recommendations),
      disclaimer: str(r.disclaimer),
      urgent: r.isUrgent === true,
      reviewer: [str(r.reviewerName), qual].filter(Boolean).join(", "),
      registration: str(r.reviewerRegistrationNumber),
      signedAt: time(r.signedAt),
      pdfUrl: str(r.pdfUrl)
    };
  },

  /** Creates the case with the consents, then uploads the files. Returns the new case id. */
  async createCase(input: { reason: string; scanType: ScanType; familyAccessId: string | null; paidVault: boolean; sendToAbha: boolean; improveAi: boolean }) {
    const data = obj(
      await api.post<unknown>("/scan/cases", {
        reason: input.reason,
        expectedModality: SCAN_MODALITY[input.scanType],
        ...(input.familyAccessId ? { familyAccessId: input.familyAccessId } : null),
        consents: { second_opinion: true, research: input.improveAi, abha_link: input.sendToAbha, paid_vault: input.paidVault }
      })
    );
    const id = str(obj(data.case)._id);
    if (!id) bad();
    const alert = obj(data.redFlagAlert);
    return { id, urgentMessage: alert.urgent === true ? str(alert.messageEn) : "" };
  },

  async uploadFiles(caseId: string, files: PickedScanFile[]): Promise<void> {
    const groups: [string, PickedScanFile[]][] = [
      ["scan_dicom", files.filter((f) => !isReportPdf(f))],
      ["centre_report", files.filter(isReportPdf)]
    ];
    for (const [role, list] of groups) {
      if (!list.length) continue;
      const form = new FormData();
      form.append("itemRole", role);
      form.append("uploadChannel", "phone_file");
      list.forEach((f) => form.append("files", { uri: f.uri, name: f.name, type: f.mimeType || "application/octet-stream" } as unknown as Blob));
      await api.upload(`/scan/cases/${encodeURIComponent(caseId)}/upload`, form);
    }
  }
};
