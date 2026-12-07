import { formatDate, formatSlot } from "@/features/rekha/services/rekhaService";
import type { RkBooking } from "@/features/rekha/services/rekhaBookingsService";

const SERVICE_NAME: Record<string, string> = {
  hospital_visit: "Hospital visit",
  report_pickup: "Report collection",
  park_walk: "Park walk",
  approved_addon: "Companion service"
};

/** Plain-language service name from the backend serviceType + duration code. */
export function serviceName(b: Pick<RkBooking, "serviceType" | "durationCode" | "expectedHours">): string {
  const base = SERVICE_NAME[b.serviceType] ?? "Rekha service";
  if (b.durationCode === "half_day") return `${base} (half day)`;
  if (b.durationCode === "full_day") return `${base} (full day)`;
  if (b.durationCode === "hourly" && b.expectedHours) return `${base} (${b.expectedHours} h)`;
  return base;
}

export function whenText(b: Pick<RkBooking, "date" | "slotStart">): string {
  return [b.date && formatDate(b.date), b.slotStart && formatSlot(b.slotStart)].filter(Boolean).join(" · ");
}
