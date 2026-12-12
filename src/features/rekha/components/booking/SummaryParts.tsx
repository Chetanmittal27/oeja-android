import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { formatDate, formatMinutes, formatSlot, rupees } from "@/features/rekha/services/rekhaService";
import { isHourly, scheduleOf } from "@/features/rekha/validation/rekhaValidation";
import type { BookablePatient, RekhaBookingForm, RekhaServiceType } from "@/features/rekha/types/rekhaTypes";
import { ui } from "@/theme/ui";
import { sharedStyles } from "./BookingUi";
import type { BookingPrice } from "./useBookingPrice";

export const SERVICE_LABEL: Record<RekhaServiceType, string> = {
  hospital_visit: "Hospital visit",
  report_pickup: "Report collection and drop",
  park_walk: "Park walk",
  approved_addon: "Other approved help"
};

export const TRAVEL_LABEL: Record<string, string> = { cab: "Cab", auto: "Auto", ambulance: "Ambulance", own_vehicle: "Own vehicle" };

export function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={s.row}>
      <Text style={s.rowLabel}>{label}</Text>
      <Text style={[s.rowValue, strong && s.rowStrong]}>{value}</Text>
    </View>
  );
}

/** Everything the patient chose, in plain words, before they confirm. */
export function BookingSummary({ form, patients }: { form: RekhaBookingForm; patients: BookablePatient[] }) {
  const patient = patients.find((p) => p.id === form.patientId);
  const schedule = scheduleOf(form);
  const hourly = isHourly(form);
  const duration = hourly ? `${form.expectedHours} hour${form.expectedHours === 1 ? "" : "s"} (by the hour)` : (() => {
    const d = form.hospital?.durations.find((x) => x.code === form.duration);
    return d ? `${d.label} (up to ${formatMinutes(d.minutes)})` : "—";
  })();
  return (
    <View style={sharedStyles.card}>
      <Row label="Service" value={SERVICE_LABEL[form.serviceType]} />
      <Row label="Patient" value={patient?.name ?? "—"} />
      {form.manualHospital ? (
        <>
          <Row label="Hospital" value={form.manualHospital.name.trim()} />
          <Row label="Hospital address" value={Object.values(form.manualHospital.address).map((value) => value.trim()).join(", ")} />
        </>
      ) : form.hospital ? <Row label="Hospital" value={form.hospital.name} /> : null}
      {form.department ? <Row label="Department" value={form.department} /> : null}
      <Row label="When" value={hourly && form.bookingMode === "instant" ? "Now (instant)" : schedule ? `${formatDate(schedule.date)}, ${formatSlot(schedule.time)}` : "—"} />
      <Row label="Length" value={duration} />
      <Row label="Pick-up" value={form.pickupAddress.trim() || "—"} />
      <Row label="Drop" value={(form.dropSame ? form.pickupAddress : form.dropAddress).trim() || "—"} />
      {form.travelMode ? <Row label="Travel" value={TRAVEL_LABEL[form.travelMode] ?? form.travelMode} /> : null}
      <Row label="Rekha companion" value={form.helper ? form.helper.name : "Oeja will assign one"} />
      {hourly && form.addons.length > 0 ? <Row label="Add-ons" value={form.addons.map((a) => SERVICE_LABEL[a]).join(", ")} /> : null}
      {form.notes.trim() ? <Row label="Notes" value={form.notes.trim()} /> : null}
    </View>
  );
}

/** Price lines and the amount to pay now. */
export function PriceBreakdown({ price }: { price: BookingPrice }) {
  return (
    <View style={sharedStyles.card}>
      {price.lines.map((l) => <Row key={l.label} label={l.label} value={rupees(l.paise)} />)}
      <View style={s.divider} />
      <Row label="Pay now" value={rupees(price.payNowPaise)} strong />
      {price.estimatedFullPaise !== null ? (
        <Text style={s.fine}>Estimated total for the whole booked time: {rupees(price.estimatedFullPaise)}. The final bill depends on the actual time Rekha stays with you.</Text>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", gap: 16 },
  rowLabel: { fontSize: 15, color: ui.textSoft, flexShrink: 0, maxWidth: "42%" },
  rowValue: { flex: 1, fontSize: 16, fontWeight: "700", color: ui.text, textAlign: "right" },
  rowStrong: { fontSize: 20, fontWeight: "800" },
  divider: { height: 1, backgroundColor: ui.border },
  fine: { fontSize: 14, lineHeight: 20, color: ui.textSoft }
});
