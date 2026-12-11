import { api, http } from "@/services/api/apiClient";
import { appendDocument } from "@/services/api/appendDocument";
import type { RekhaChatFilePart, RekhaChatMessage, RekhaChatPage, RekhaOutgoingMessage, RekhaQrAction } from "../types/rekhaChatTypes";

const path = (bookingId: string) => `/rekha/bookings/${encodeURIComponent(bookingId)}/chat`;
const messagePath = (bookingId: string, messageId: string) => `${path(bookingId)}/${encodeURIComponent(messageId)}`;

export const rekhaChatService = {
  page: (bookingId: string, signal?: AbortSignal, before?: string) =>
    api.get<RekhaChatPage>(path(bookingId), { signal, params: before ? { before } : undefined }),
  async send(bookingId: string, message: RekhaOutgoingMessage, onProgress: (percent: number) => void) {
    const headers = { "Idempotency-Key": message.key };
    if (!message.attachment) {
      return api.post<{ message: RekhaChatMessage }>(path(bookingId), { text: message.text }, { headers });
    }
    const form = new FormData();
    form.append("text", message.text);
    await appendDocument(form, "attachment", message.attachment);
    return api.upload<{ message: RekhaChatMessage }>(path(bookingId), form, {
      headers,
      onUploadProgress: ({ progress }) => { if (progress !== undefined) onProgress(Math.round(progress * 100)); },
    });
  },
  decide: (bookingId: string, messageId: string, action: RekhaQrAction, signal?: AbortSignal) =>
    api.post<{ message: RekhaChatMessage }>(`${messagePath(bookingId, messageId)}/qr-action`, { action }, { signal }),
  read: (bookingId: string, messageIds: string[]) =>
    api.post<void>(`${path(bookingId)}/read`, { messageIds }),
  async attachment(bookingId: string, messageId: string, part: RekhaChatFilePart, signal: AbortSignal) {
    const response = await http.get<ArrayBuffer>(`${messagePath(bookingId, messageId)}/files/${part}`, {
      responseType: "arraybuffer", signal, timeout: 120_000,
    });
    return {
      bytes: new Uint8Array(response.data),
      type: String(response.headers["content-type"] || ""),
      name: /filename="([^"]+)"/.exec(String(response.headers["content-disposition"]))?.[1] ?? "Attachment",
    };
  },
};
