import React from "react";
import { useRekhaPricing } from "@/features/rekha/hooks/rekhaHooks";
import { rupees } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { SERVICE_TYPES } from "@/features/rekha/validation/rekhaValidation";
import type { RekhaBookingForm, RekhaServiceType } from "@/features/rekha/types/rekhaTypes";
import { ChoiceCard, Heading, Notice } from "./BookingUi";
import { SERVICE_LABEL } from "./SummaryParts";

const DESCRIPTION: Record<RekhaServiceType, string> = {
  hospital_visit: "A trained companion meets the patient and stays through the hospital visit: queue, billing, pharmacy.",
  report_pickup: "Rekha collects reports from the hospital or lab and brings them home. Needs a signed family authorisation.",
  park_walk: "An accompanied walk close to home, at a pace that suits the patient.",
  approved_addon: "Other non-medical help approved by Oeja."
};
const ICON: Record<RekhaServiceType, "hospital-building" | "file-document-outline" | "walk" | "hand-heart-outline"> = {
  hospital_visit: "hospital-building",
  report_pickup: "file-document-outline",
  park_walk: "walk",
  approved_addon: "hand-heart-outline"
};

export function ServiceStep() {
  const serviceType = useBookingStore((s) => s.serviceType);
  const bookingMode = useBookingStore((s) => s.bookingMode);
  const addons = useBookingStore((s) => s.addons);
  const set = useBookingStore((s) => s.set);
  const hourly = useRekhaPricing().data?.hourly;

  const priceHint = (code: RekhaServiceType): string => {
    const fee = hourly?.addonPaise[code];
    if (code === "hospital_visit") return hourly?.upToThreeDayPaise != null ? `By the hour from ${rupees(hourly.upToThreeDayPaise)} per hour, or a half or full day package.` : "";
    return fee ? `Service fee ${rupees(fee)} plus the hourly rate.` : "";
  };

  const choose = (code: RekhaServiceType) => {
    const patch: Partial<RekhaBookingForm> = { serviceType: code, helper: null, addons: addons.filter((a) => a !== code) };
    if (code !== "hospital_visit") patch.duration = "hourly"; // only a hospital visit has day packages
    if (code === "park_walk" || code === "approved_addon") { patch.hospital = null; patch.department = ""; }
    set(patch);
  };

  return (
    <>
      <Heading hint="Rekha is non-medical help only.">What do you need help with?</Heading>
      {SERVICE_TYPES.map((code) => (
        <ChoiceCard key={code} icon={ICON[code]} title={SERVICE_LABEL[code]} sub={[DESCRIPTION[code], priceHint(code)].filter(Boolean).join(" ")} selected={serviceType === code} onPress={() => choose(code)} />
      ))}

      <Heading>When do you need Rekha?</Heading>
      <ChoiceCard icon="calendar-clock" title="Choose a date and time" sub="Book ahead for a visit you have planned." selected={bookingMode === "scheduled"} onPress={() => set({ bookingMode: "scheduled" })} />
      <ChoiceCard icon="flash-outline" title="Needed now" sub="Start straight away. Booked by the hour." selected={bookingMode === "instant"} onPress={() => set({ bookingMode: "instant", duration: "hourly" })} />
      {bookingMode === "instant" ? (
        <Notice tone="warn" title="Instant bookings cannot be cancelled">Once your payment is confirmed, an instant booking cannot be cancelled.</Notice>
      ) : null}
    </>
  );
}
