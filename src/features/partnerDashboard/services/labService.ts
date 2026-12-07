import { env } from "@/config/env";
import type { PickedDocument } from "@/features/registration/types";
import { api } from "@/services/api/apiClient";
import { ApiError } from "@/services/api/apiError";
import { appendDocument } from "@/services/api/appendDocument";
import type { RequestStatus } from "../config/partnerPortal";

export type LabBookingInput = {
  requestKey: string;
  reference: string;
  testName: string;
  collectionMode: "walk-in" | "home";
  collectionAddress?: string;
  scheduledAt: string;
};

export type LabBooking = Omit<LabBookingInput, "requestKey"> & {
  _id: string;
  status: RequestStatus;
  report?: { uploadedAt: string };
};

export type LabOperations = { bookings: LabBooking[]; tests: string[] };
export type LabBookingStatus = Extract<RequestStatus, "accepted" | "progress" | "declined">;

const LAB = "/partner/lab";
const STATUSES: readonly RequestStatus[] = ["new", "accepted", "progress", "done", "declined"];
const bookingPath = (id: string) => `${LAB}/bookings/${encodeURIComponent(id)}`;

export const labService = {
  async operations(signal?: AbortSignal): Promise<LabOperations> {
    const data = await api.get<LabOperations>(`${LAB}/operations`, { signal });
    if (!Array.isArray(data?.bookings) || !Array.isArray(data.tests)
      || data.tests.some((test) => typeof test !== "string")
      || data.bookings.some((booking) => !booking || typeof booking._id !== "string"
        || typeof booking.reference !== "string" || typeof booking.testName !== "string"
        || typeof booking.scheduledAt !== "string" || !STATUSES.includes(booking.status)
        || (booking.collectionMode !== "walk-in" && booking.collectionMode !== "home"))) {
      throw new ApiError("unknown", "The lab service returned an unexpected response.");
    }
    return data;
  },
  createBooking: (booking: LabBookingInput) => api.post(`${LAB}/bookings`, booking),
  updateStatus: (id: string, status: LabBookingStatus) => api.patch(`${bookingPath(id)}/status`, { status }),
  async uploadReport(id: string, document: PickedDocument) {
    const form = new FormData();
    await appendDocument(form, "file", document);
    return api.upload<void>(`${bookingPath(id)}/report`, form);
  },
  async getReportUrl(id: string) {
    const result = await api.get<{ path?: string; url?: string }>(`${bookingPath(id)}/report`);
    if (typeof result?.url === "string" && /^https:\/\/[^\s]+$/i.test(result.url)) return result.url;
    if (typeof result?.path === "string" && /^\/api\/vault\/local-object\/[\w.-]+$/.test(result.path)) {
      return `${env.apiBaseUrl.replace(/\/api$/, "")}${result.path}`;
    }
    throw new ApiError("unknown", "The report link is unavailable.");
  },
};
