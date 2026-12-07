import { api } from "@/services/api/apiClient";
import { appendDocument } from "@/services/api/appendDocument";

/**
 * Rekha during/after-visit API, verified in the web backend (routes/rekha.routes.js, controllers/rekhaOperations.controller.js,
 * services/rekhaChat.service.js, services/rekhaShift.service.js). Patient role (booker or a family member with canTrack).
 *   GET  /rekha/bookings/:id                          { booking }  (finalBill, abhaSync, helper card, hasActiveEmergency)
 *   GET  /rekha/bookings/:id/timeline                 { ratings[{direction,stars,comment}], emergencies[{status}] }
 *   GET  /rekha/bookings/:id/chat                     { messages[] }  oldest first, max 300, no pagination
 *   POST /rekha/bookings/:id/chat                     { messageType:'text', text<=2000 } -> { message }
 *   POST /rekha/bookings/:id/chat/:msgId/qr-action    { action: approve|reject|flag_fake_qr, paidReference?, flagReason? } -> { message, complaint? }
 *   POST /rekha/bookings/:id/masked-call              -> { maskedCall{provider,maskedBridgeNumber,sessionPin,expiresAt,privacyNotice} }  (sandbox stub)
 *   GET  /rekha/bookings/:id/shifts                   { shifts[] }
 *   POST /rekha/bookings/:id/shifts/replacement       { replacementHelperId } -> { shift }
 *   POST /rekha/bookings/:id/shifts/handover          { familyConfirmedArrival?, handoverNotes? } -> { previousShift, nextShift }
 *   GET  /rekha/workers                               { workers[] } (replacement candidates)
 *   POST /rekha/bookings/:id/emergency                { called108First?, description? } -> { incident{status} }
 *   POST /rekha/bookings/:id/sync-abha                { consentGiven:true } -> { synced, recordsSavedCount } (no ABDM call is made)
 *   POST /rekha/bookings/:id/visit-photos             multipart field `photo` (JPEG/PNG, 15 MB) -> { message, vaultRecord }
 *   POST /rekha/bookings/:id/ratings                  { stars 1-5, tags[], comment<=1000 } -> { rating }
 *   POST /rekha/bookings/:id/complaints               { category, description<=2000 } -> { complaint }
 * Responses are reduced to what the screens show. Never log them: they hold personal and health data.
 * Not used: settle-balance (the backend marks a balance paid without charging anything) and insurance-claims (sandbox).
 */

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : typeof v === "number" ? String(v) : "");
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const time = (v: unknown): number | null => {
  const s = str(v);
  if (!s) return null;
  const t = new Date(s).getTime();
  return Number.isFinite(t) ? t : null;
};
const bad = (): never => { throw new Error("Unexpected response"); };
/** External links and images are only ever opened or rendered when they are https. */
const https = (v: unknown): string => { const s = str(v); return /^https:\/\//i.test(s) ? s : ""; };
const base = (id: string) => `/rekha/bookings/${encodeURIComponent(id)}`;

export const ENDED_VISIT_STATUSES = ["service_ended", "completed", "closed"];
/** Visit states in which a worker is with the patient (the only time a shift handover makes sense). */
export const ACTIVE_VISIT_STATUSES = ["met_patient", "checked_in", "at_hospital", "in_queue", "in_progress", "test_done", "leaving"];

/* ---------- types ---------- */

export interface VisitFinalBill {
  bookedHours: number | null;
  actualMinutes: number;
  graceMinutes: number;
  extraBlocks: number;
  billableMinutes: number;
  serviceFeePaise: number;
  addonsPaise: number;
  tripProtectionFeePaise: number;
  totalPaise: number;
  upfrontPaidPaise: number;
  balanceDuePaise: number;
  refundDuePaise: number;
  balanceStatus: string;
}

export interface VisitAbhaSync { synced: boolean; recordCount: number; syncedAt: number | null }

export interface VisitBooking {
  id: string;
  status: string;
  visitStatus: string;
  hospitalName: string;
  department: string;
  date: string;
  slotStart: string;
  serviceType: string;
  expectedHours: number | null;
  durationMinutes: number | null;
  helperId: string;
  helperFirstName: string;
  hasHelper: boolean;
  hasActiveEmergency: boolean;
  finalBill: VisitFinalBill | null;
  abhaSync: VisitAbhaSync;
}

export interface QrPayment {
  payeeName: string;
  payeeVpa: string;
  amountPaise: number | null;
  purpose: string;
  status: string;
  qrImageUrl: string;
  paidReference: string;
  flagReason: string;
  approvedAt: number | null;
  receiptUrl: string;
}

export interface ChatMessage {
  id: string;
  senderRole: string;
  senderName: string;
  messageType: string;
  text: string;
  attachmentUrl: string;
  attachmentName: string;
  attachmentMimeType: string;
  createdAt: number | null;
  savedToVault: boolean;
  qr: QrPayment | null;
}

export interface MaskedCall { provider: string; bridgeNumber: string; pin: string; expiresAt: number | null; notice: string }

export interface ShiftInfo {
  id: string;
  number: number;
  status: string;
  workerName: string;
  replacementName: string;
  plannedHours: number | null;
  startedAt: number | null;
  endedAt: number | null;
  overlapStartedAt: number | null;
  overlapEndsAt: number | null;
}

export interface ReplacementWorker { id: string; name: string; locality: string; rating: number; ratingCount: number; languages: string[] }

export interface VisitTimelineExtras { rating: { stars: number; comment: string } | null; activeEmergency: boolean }

export type ComplaintCategory = "late_arrival" | "misconduct" | "billing_dispute" | "fake_qr" | "off_app_deal" | "other";
export type QrAction = "approve" | "reject" | "flag_fake_qr";

/* ---------- parsers ---------- */

function parseFinalBill(raw: unknown): VisitFinalBill | null {
  const f = obj(raw);
  if (!f.computedAt) return null;
  return {
    bookedHours: num(f.bookedHours),
    actualMinutes: num(f.actualMinutes) ?? 0,
    graceMinutes: num(f.graceMinutesApplied) ?? 0,
    extraBlocks: num(f.extraHalfHourBlocks) ?? 0,
    billableMinutes: num(f.billableMinutes) ?? 0,
    serviceFeePaise: num(f.serviceFeePaise) ?? 0,
    addonsPaise: num(f.addonsPaise) ?? 0,
    tripProtectionFeePaise: num(f.tripProtectionFeePaise) ?? 0,
    totalPaise: num(f.totalAmountPaise) ?? 0,
    upfrontPaidPaise: num(f.upfrontPaidPaise) ?? 0,
    balanceDuePaise: num(f.balanceDuePaise) ?? 0,
    refundDuePaise: num(f.refundDuePaise) ?? 0,
    balanceStatus: str(f.balancePaymentStatus)
  };
}

function parseBooking(b: Raw): VisitBooking {
  const id = str(b._id);
  if (!id) bad();
  const helper = obj(b.helper);
  const sync = obj(b.abhaSync);
  const name = str(helper.name);
  return {
    id,
    status: str(b.status),
    visitStatus: str(b.visitStatus),
    hospitalName: str(obj(b.hospital).name),
    department: str(b.department),
    date: str(b.date),
    slotStart: str(b.slotStart),
    serviceType: str(b.serviceType) || "hospital_visit",
    expectedHours: num(b.expectedHours),
    durationMinutes: num(b.durationMinutes),
    helperId: str(helper.id),
    helperFirstName: name.split(" ")[0] ?? "",
    hasHelper: Object.keys(helper).length > 0,
    hasActiveEmergency: b.hasActiveEmergency === true,
    finalBill: parseFinalBill(b.finalBill),
    abhaSync: { synced: sync.synced === true, recordCount: Array.isArray(sync.recordIds) ? sync.recordIds.length : 0, syncedAt: time(sync.syncedAt) }
  };
}

function parseMessage(m: Raw): ChatMessage {
  const id = str(m._id);
  if (!id) bad();
  const q = obj(m.qrPayment);
  const hasQr = str(m.messageType) === "qr_payment_request" && Object.keys(q).length > 0;
  return {
    id,
    senderRole: str(m.senderRole),
    senderName: str(m.senderName),
    messageType: str(m.messageType) || "text",
    text: str(m.text),
    attachmentUrl: https(m.attachmentUrl),
    attachmentName: str(m.attachmentName).slice(0, 120),
    attachmentMimeType: str(m.attachmentMimeType).toLowerCase(),
    createdAt: time(m.createdAt),
    savedToVault: m.savedToAbha === true,
    qr: hasQr
      ? {
          payeeName: str(q.payeeName),
          payeeVpa: str(q.payeeVpa),
          amountPaise: num(q.amountPaise),
          purpose: str(q.purpose),
          status: str(q.status),
          qrImageUrl: https(q.qrImageUrl),
          paidReference: str(q.paidReference),
          flagReason: str(q.flagReason),
          approvedAt: time(q.approvedAt),
          receiptUrl: https(q.receiptUrl)
        }
      : null
  };
}

function personName(raw: unknown): string {
  const u = obj(obj(raw).user);
  const first = str(u.firstName);
  const last = str(u.lastName);
  return [first, last ? `${last[0]}.` : ""].filter(Boolean).join(" ");
}

function parseShift(s: Raw): ShiftInfo {
  const id = str(s._id);
  if (!id) bad();
  const handover = obj(s.handover);
  return {
    id,
    number: num(s.shiftNumber) ?? 1,
    status: str(s.status),
    workerName: personName(s.helper) || "Worker",
    replacementName: personName(s.replacementHelper),
    plannedHours: num(s.plannedHours),
    startedAt: time(s.startedAt),
    endedAt: time(s.endedAt),
    overlapStartedAt: time(handover.overlapStartedAt),
    overlapEndsAt: time(handover.minOverlapEndsAt)
  };
}

/* ---------- calls ---------- */

export const rekhaVisitService = {
  async booking(id: string): Promise<VisitBooking> {
    return parseBooking(obj(obj(await api.get<unknown>(base(id))).booking));
  },

  async timelineExtras(id: string): Promise<VisitTimelineExtras> {
    const d = obj(await api.get<unknown>(`${base(id)}/timeline`));
    const mine = arr(d.ratings).find((r) => str(r.direction) === "booker_to_helper");
    const stars = num(mine?.stars);
    return {
      rating: mine && stars ? { stars, comment: str(mine.comment) } : null,
      activeEmergency: d.hasActiveEmergency === true
    };
  },

  async chat(id: string, signal?: AbortSignal): Promise<ChatMessage[]> {
    const d = obj(await api.get<unknown>(`${base(id)}/chat`, { signal }));
    return arr(d.messages).map(parseMessage);
  },

  async sendText(id: string, text: string): Promise<ChatMessage> {
    const d = obj(await api.post<unknown>(`${base(id)}/chat`, { messageType: "text", text: text.trim().slice(0, 2000) }));
    return parseMessage(obj(d.message));
  },

  async maskedCall(id: string): Promise<MaskedCall> {
    const m = obj(obj(await api.post<unknown>(`${base(id)}/masked-call`)).maskedCall);
    return {
      provider: str(m.provider),
      bridgeNumber: str(m.maskedBridgeNumber),
      pin: str(m.sessionPin),
      expiresAt: time(m.expiresAt),
      notice: str(m.privacyNotice)
    };
  },

  /** Returns the updated message exactly as the backend stored it, and whether a complaint was opened. */
  async qrAction(id: string, messageId: string, action: QrAction, extra: { paidReference?: string; flagReason?: string }): Promise<{ message: ChatMessage; complaintOpened: boolean }> {
    const body = {
      action,
      ...(action === "approve" && extra.paidReference ? { paidReference: extra.paidReference.slice(0, 100) } : null),
      ...(action === "flag_fake_qr" && extra.flagReason ? { flagReason: extra.flagReason.slice(0, 300) } : null)
    };
    const d = obj(await api.post<unknown>(`${base(id)}/chat/${encodeURIComponent(messageId)}/qr-action`, body));
    return { message: parseMessage(obj(d.message)), complaintOpened: Object.keys(obj(d.complaint)).length > 0 };
  },

  async shifts(id: string): Promise<ShiftInfo[]> {
    return arr(obj(await api.get<unknown>(`${base(id)}/shifts`)).shifts).map(parseShift);
  },

  async replacementCandidates(serviceType: string, excludeHelperId: string): Promise<ReplacementWorker[]> {
    const d = obj(await api.get<unknown>("/rekha/workers", { params: { serviceType, ...(excludeHelperId ? { excludeHelperId } : null) } }));
    return arr(d.workers).flatMap((w) => {
      const id = str(w.id);
      return id ? [{
        id,
        name: str(w.name) || "Worker",
        locality: str(w.locality),
        rating: num(w.ratingAvg) ?? 0,
        ratingCount: num(w.ratingCount) ?? 0,
        languages: Array.isArray(w.languages) ? w.languages.map(str).filter(Boolean) : []
      }] : [];
    });
  },

  async requestReplacement(id: string, replacementHelperId: string): Promise<void> {
    await api.post(`${base(id)}/shifts/replacement`, { replacementHelperId });
  },

  /** `familyConfirmedArrival` true is the family-at-bedside path; false/omitted needs the replacement overlap to be complete. */
  async handover(id: string, familyConfirmedArrival: boolean, handoverNotes: string): Promise<{ handedOver: boolean }> {
    const d = obj(await api.post<unknown>(`${base(id)}/shifts/handover`, {
      familyConfirmedArrival,
      ...(handoverNotes ? { handoverNotes: handoverNotes.slice(0, 1000) } : null)
    }));
    return { handedOver: Object.keys(obj(d.previousShift)).length > 0 };
  },

  /** Backend-confirmed incident status only. */
  async emergency(id: string, called: boolean, note: string): Promise<{ status: string }> {
    const d = obj(await api.post<unknown>(`${base(id)}/emergency`, { called108First: called, ...(note ? { description: note.slice(0, 1500) } : null) }));
    const status = str(obj(d.incident).status);
    if (!status) bad();
    return { status };
  },

  async syncToVault(id: string): Promise<{ recordsSaved: number }> {
    const d = obj(await api.post<unknown>(`${base(id)}/sync-abha`, { consentGiven: true }));
    if (d.synced !== true) bad();
    return { recordsSaved: num(d.recordsSavedCount) ?? 0 };
  },

  async uploadVisitPhoto(id: string, file: { uri: string; name: string; mimeType?: string }): Promise<string> {
    const form = new FormData();
    await appendDocument(form, "photo", file);
    const d = obj(await api.upload<unknown>(`${base(id)}/visit-photos`, form));
    return str(d.message);
  },

  async rate(id: string, stars: number, tags: string[], comment: string): Promise<void> {
    await api.post(`${base(id)}/ratings`, { stars, tags: tags.slice(0, 8), ...(comment ? { comment: comment.slice(0, 1000) } : null) });
  },

  /** Returns a reference only if the backend sent one. */
  async complaint(id: string, category: ComplaintCategory, description: string): Promise<{ reference: string; severity: string }> {
    const d = obj(obj(await api.post<unknown>(`${base(id)}/complaints`, { category, description: description.trim().slice(0, 2000) })).complaint ?? {});
    return { reference: str(d._id), severity: str(d.severity) };
  }
};
