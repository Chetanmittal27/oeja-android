import { ApiError } from "@/services/api/apiError";
import { api } from "@/services/api/apiClient";
import { appendDocument } from "@/services/api/appendDocument";
import type { DemoPayment } from "@/features/care/services/demoRazorpay";
import type {
  CaseStage, PickedScanFile, ScanBootstrap, ScanCase, ScanCaseDetail, ScanConsentSelection, ScanIntake, ScanPaymentState, ScanPolicy, ScanReportData, ScanStep, ScanSubmission, ScanType
} from "@/features/scan/types/scanTypes";
import { SCAN_MODALITY } from "@/features/scan/types/scanTypes";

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
  prep_failed: "Check failed", detected: "Files detected", preparing: "Preparing images", ready: "Images prepared",
  quoted: "Quote available", paid: "Payment recorded", ai_running: "Processing images", ai_done: "Image processing complete",
  ai_failed: "Image processing failed"
};
function paymentLabel(hold: Raw) {
  const status = str(hold.status);
  if (!status || status === "none") return "";
  if (hold.provider !== "razorpay") return "Legacy payment record · verification unavailable";
  const labels: Record<string, string> = {
    order_created: "Authorization pending", authorized_hold: "Authorized payment hold", captured: "Payment captured",
    refunded: "Payment refunded", release_pending: "Release pending", refund_pending: "Refund pending",
  };
  return labels[status] || "Payment status unavailable";
}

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
  const demo = obj(c.demoPayment);
  const method = demo.method;
  const amount = num(demo.amount);
  const completedAt = time(demo.completedAt);
  const demoReceipt: DemoPayment | null = (method === "upi" || method === "card" || method === "netbanking") &&
    amount !== null && amount > 0 && completedAt !== null ? { method, amount, completedAt } : null;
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
    urgent: c.urgent === true,
    tier: c.turnaroundTier === "urgent_1h" ? "urgent_1h" : "normal_24h",
    modality: str(quote.modality) || str(obj(c.safetyCheck).detectedModality) || str(c.expectedModality),
    paymentStatus: demoReceipt ? "Demo receipt available" : paymentLabel(obj(c.paymentHold)),
    demoReceipt,
  };
}

function buildSteps(c: Raw, fileCount: number): ScanStep[] {
  const status = str(c.status);
  const reviewStarted = ["reading", "in_review", "clinical_lead_review", "signed", "delivered"].includes(status);
  const signed = status === "signed" || status === "delivered";
  const checksComplete = ["checked", "queued"].includes(status) || reviewStarted || !!time(obj(c.safetyCheck).checkedAt);
  return [
    { title: "Case created", sub: "The case is on file", state: "done" },
    { title: "Files received", sub: status === "ops_download_pending" ? "Waiting for centre files" : `${fileCount} saved`,
      state: fileCount ? "done" : "active" },
    { title: "Consent", sub: c.secondOpinionConsented === true ? "Clinical consent recorded" : "Waiting for consent",
      state: c.secondOpinionConsented === true ? "done" : fileCount ? "active" : "todo" },
    { title: "Safety and identity checks", sub: status === "mismatch_paused" ? "Patient action required" : checksComplete ? "Checked" : "Waiting for checks",
      state: checksComplete ? "done" : status === "mismatch_paused" || status === "consented" ? "active" : "todo" },
    { title: "Radiologist review", sub: status === "clinical_lead_review" ? "Clinical lead reviewing" : status === "needs_more" ? "More images requested"
        : reviewStarted ? "Specialist review" : "Awaiting review",
      state: signed ? "done" : reviewStarted || status === "queued" || status === "needs_more" ? "active" : "todo" },
    { title: "Signed report", sub: signed ? "Available" : "Released after sign-off", state: signed ? "done" : "todo" },
  ];
}

function statusNote(status: string, c: Raw): string {
  if (status === "mismatch_paused") return "Confirm that the scan belongs to the patient or cancel the case.";
  if (status === "needs_more") return str(obj(c.needsMoreDetails).message) || "The radiologist needs more images to continue the review.";
  if (status === "rejected") return str(c.rejectionReason) || "This case could not be accepted.";
  if (status === "refunded") return "This case is closed. See payment status for verification.";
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
    const modalities: ScanBootstrap["modalities"] = {};
    (["X-ray", "CT scan", "MRI"] as ScanType[]).forEach((t) => {
      const p = priceFor(t === "X-ray" ? ["CR", "DX"] : [SCAN_MODALITY[t]]);
      if (p !== undefined) {
        prices[t] = p;
        modalities[t] = t === "X-ray" ? accepted.includes("CR") ? "CR" : "DX" : SCAN_MODALITY[t];
      }
    });
    const sla = num(config.normalSlaMinutes);
    return {
      prices,
      vaultAddOn: num(pricing.paidVaultAnnualInr) ?? 0,
      urgentSurcharge: num(pricing.urgentSurchargeInr) ?? 0,
      normalHours: sla ? sla / 60 : null,
      urgentMinutes: num(config.urgentSlaMinutes),
      modalities,
      allowFilmPhoto: config.allowXrayFilmPhotoWithWarning === true,
      paymentAvailable: data.paymentAvailable === true,
      requiredHistory: arr(config.intakeQuestions).some((entry) => entry.id === "q2_history" && entry.required === true),
      policies: arr(data.policies).flatMap((entry): ScanPolicy[] => {
        const type = entry.consentType;
        if (type !== "second_opinion" && type !== "research" && type !== "abha_link" && type !== "paid_vault") return [];
        return [{ type, version: str(entry.version), title: str(entry.titleEn), text: str(entry.fullTextEn),
          titleHi: str(entry.titleHi), textHi: str(entry.fullTextHi) }];
      }),
      members: arr(data.bookableFamily)
        .map((m) => ({ accessId: str(m.accessId), name: str(m.fullName) || "Family member" }))
        .filter((m) => m.accessId)
    };
  },

  async cases(signal?: AbortSignal): Promise<ScanCase[]> {
    const data = obj(await api.get<unknown>("/scan/cases", { signal }));
    if (!Array.isArray(data.cases)) bad();
    return arr(data.cases).map(parseCase);
  },

  async caseDetail(id: string, signal?: AbortSignal): Promise<ScanCaseDetail> {
    const data = obj(await api.get<unknown>(`/scan/cases/${encodeURIComponent(id)}`, { signal }));
    const c = obj(data.case);
    const base = parseCase(c);
    const fileCount = arr(data.items).length;
    const hold = obj(c.paymentHold);
    const authorizedAt = time(hold.authorizedAt);
    const amount = num(hold.amountInr);
    return { ...base, steps: buildSteps(c, fileCount), note: statusNote(base.status, c), fileCount,
      canAddFiles: base.status === "needs_more" || base.status === "prep_failed",
      checkedAt: time(obj(c.safetyCheck).checkedAt),
      assignedAt: time(c.assignedAt),
      consents: arr(c.consentRefs).filter((item) => item.agreed === true).map((item) => str(item.consentType)).filter(Boolean),
      paymentReceipt: hold.provider === "razorpay" && authorizedAt !== null && amount !== null && amount >= 0
        ? { amount, authorizedAt, status: base.paymentStatus, capturedAt: time(hold.capturedAt), refundedAt: time(hold.refundedAt) }
        : null,
    };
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
      deliveredAt: c.status === "delivered" ? time(c.updatedAt) : null,
      vaultRecordId: str(c.vaultRecordId), vaultPatientId: str(c.patientProfile),
      abhaLinked: obj(data.careContext).status === "linked",
      comparison: str(obj(data.comparisonMeta).patientLabel) || str(obj(data.comparisonMeta).label),
    };
  },

  async createCase(input: ScanIntake, language: "en" | "hi", modality: string, requestId: string, paidVault: boolean): Promise<ScanSubmission> {
    const dependent = input.dependent;
    const data = obj(
      await api.post<unknown>("/scan/cases", {
        reason: input.reason,
        intakeAnswers: { q1Symptoms: input.reason, q2History: input.medicalHistory, q3Question: input.question },
        expectedModality: modality,
        clientRequestId: requestId,
        paidVaultRequested: paidVault,
        familyAccessId: input.familyAccessId ?? undefined,
        turnaroundTier: input.turnaroundTier,
        uploadChannel: input.channel,
        filmPhotoWarningAccepted: input.filmPhotoWarningAccepted,
        language,
        ...(dependent ? { actingFor: {
          isActingForOther: true, relationship: "guardian", patientName: dependent.patientName.trim(),
          patientAge: Number(dependent.patientAge), patientGender: dependent.patientGender, isMinor: Number(dependent.patientAge) < 18,
        } } : {}),
      })
    );
    const c = obj(data.case);
    const id = str(c._id);
    if (!id) bad();
    const alert = obj(data.redFlagAlert);
    return { id, caseNo: str(c.caseNo), amount: num(obj(c.quote).price), status: str(c.status),
      requiresPayment: obj(c.paymentHold).provider === "razorpay",
      includesPaidVault: (num(obj(obj(c.quote).breakdown).vaultAddOn) ?? 0) > 0,
      urgentMessage: alert.urgent === true ? str(language === "hi" ? alert.messageHi : alert.messageEn) : "" };
  },

  async uploadFiles(caseId: string, files: PickedScanFile[], intake: Pick<ScanIntake, "channel" | "filmPhotoWarningAccepted">, onProgress?: (percent: number | null) => void): Promise<void> {
    if (!files.length) return;
    const form = new FormData();
    form.append("itemRole", files[0].role);
    form.append("idempotentUpload", "true");
    form.append("uploadChannel", intake.channel);
    if (intake.filmPhotoWarningAccepted) form.append("filmPhotoWarningAccepted", "true");
    for (const file of files) {
      if (file.file) form.append("files", file.file, file.name);
      else await appendDocument(form, "files", file);
    }
    await api.upload(`/scan/cases/${encodeURIComponent(caseId)}/upload`, form, {
      timeout: 30 * 60_000,
      onUploadProgress: (event) => onProgress?.(event.total ? Math.min(100, Math.round(event.loaded * 100 / event.total)) : null),
    });
  },

  async payment(caseId: string, start = false): Promise<ScanPaymentState> {
    const route = `/scan/cases/${encodeURIComponent(caseId)}/payment-hold`;
    const raw = obj(start ? await api.post<unknown>(route, { action: "start" }) : await api.get<unknown>(route));
    const status = str(raw.status);
    if (!status) throw new ApiError("server", "OejaScan could not verify the payment status.");
    return { status, checkoutUrl: str(raw.checkoutUrl) };
  },

  async resolveIdentity(caseId: string, action: "confirm" | "cancel") {
    await api.post(`/scan/cases/${encodeURIComponent(caseId)}/identity-confirm`, { action });
  },

  async revokeAbha(caseId: string) {
    await api.post(`/scan/cases/${encodeURIComponent(caseId)}/abha/revoke`, {});
  },

  async submitCentreLink(caseId: string, intake: ScanIntake): Promise<void> {
    await api.post(`/scan/cases/${encodeURIComponent(caseId)}/centre-link`, { url: intake.centreLink.trim(), centreName: intake.centreName.trim() });
  },

  async submitConsents(caseId: string, opts: ScanConsentSelection, demoMethod?: DemoPayment["method"]): Promise<boolean> {
    const data = obj(await api.post(`/scan/cases/${encodeURIComponent(caseId)}/consents`, {
      language: opts.language, isMinorOrManaged: opts.isMinorOrManaged, resumeSubmission: true,
      demoPaymentMethod: demoMethod,
      consents: { second_opinion: true, research: opts.research, abha_link: opts.abhaLink, paid_vault: opts.paidVault },
    }, { timeout: 600_000 }));
    return !!demoMethod && obj(obj(data.case).demoPayment).method === demoMethod;
  },
};
