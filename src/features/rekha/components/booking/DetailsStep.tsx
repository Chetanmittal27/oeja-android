import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRekhaPricing } from "@/features/rekha/hooks/rekhaHooks";
import { rupees } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { ADDRESS_MAX, addonChoices, isHourly, NOTES_MAX } from "@/features/rekha/validation/rekhaValidation";
import { ui } from "@/theme/ui";
import { ChoiceCard, Heading, Notice, sharedStyles as c } from "./BookingUi";
import { ReportAuthorization } from "./ReportAuthorization";
import { SERVICE_LABEL, TRAVEL_LABEL } from "./SummaryParts";
import { WorkerPicker } from "./WorkerPicker";

const TRAVEL = ["cab", "auto", "ambulance", "own_vehicle"] as const;

export function DetailsStep() {
  const f = useBookingStore();
  const hourlyPrices = useRekhaPricing().data?.hourly;
  const hourly = isHourly(f);

  return (
    <>
      <Heading hint="Rekha meets the patient here, stays through the visit and returns them to the drop address.">Pick-up and drop</Heading>
      <View style={c.card}>
        <Text style={c.label}>Pick-up address</Text>
        <TextInput value={f.pickupAddress} onChangeText={(pickupAddress) => f.set({ pickupAddress })} placeholder="House number, street, area, city" placeholderTextColor={ui.muted} style={[c.input, { minHeight: 76 }]} multiline maxLength={ADDRESS_MAX} accessibilityLabel="Pick-up address" />
        <Pressable onPress={() => f.set({ dropSame: !f.dropSame })} accessibilityRole="checkbox" accessibilityState={{ checked: f.dropSame }} style={s.same}>
          <MaterialCommunityIcons name={f.dropSame ? "checkbox-marked" : "checkbox-blank-outline"} size={28} color={ui.primary} />
          <Text style={s.sameText}>Drop back at the same address</Text>
        </Pressable>
        {!f.dropSame ? (
          <>
            <Text style={c.label}>Drop address</Text>
            <TextInput value={f.dropAddress} onChangeText={(dropAddress) => f.set({ dropAddress })} placeholder="Where should Rekha take the patient?" placeholderTextColor={ui.muted} style={[c.input, { minHeight: 76 }]} multiline maxLength={ADDRESS_MAX} accessibilityLabel="Drop address" />
          </>
        ) : null}
        <Text style={c.label}>How will they travel? (optional)</Text>
        <View style={c.chips}>
          {TRAVEL.map((mode) => (
            <Pressable key={mode} onPress={() => f.set({ travelMode: f.travelMode === mode ? "" : mode })} accessibilityRole="button" accessibilityState={{ selected: f.travelMode === mode }} style={[c.chip, f.travelMode === mode && c.chipOn]}>
              <Text style={[c.chipText, f.travelMode === mode && c.chipTextOn]}>{TRAVEL_LABEL[mode]}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      <Heading hint={hourly ? "Optional extras, priced by Oeja." : undefined}>Add-ons</Heading>
      {hourly ? (
        <View style={s.list}>
          {addonChoices(f.serviceType).map((code) => {
            const fee = hourlyPrice(hourlyPrices?.addonPaise[code]);
            const on = f.addons.includes(code);
            return (
              <ChoiceCard key={code} multi title={SERVICE_LABEL[code]} sub={fee ? `+ ${fee}` : undefined} selected={on} onPress={() => f.set({ addons: on ? f.addons.filter((a) => a !== code) : [...f.addons, code] })} />
            );
          })}
        </View>
      ) : (
        <Notice>Add-ons are available when you book by the hour. Day packages are a single fixed price.</Notice>
      )}

      {f.serviceType === "report_pickup" ? <ReportAuthorization /> : null}

      <WorkerPicker />

      <Heading hint="Anything Rekha should know: mobility, language, where to meet.">Notes (optional)</Heading>
      <TextInput value={f.notes} onChangeText={(notes) => f.set({ notes })} placeholder="e.g. Uses a walker and needs a wheelchair at the gate." placeholderTextColor={ui.muted} style={[c.input, { minHeight: 96 }]} multiline maxLength={NOTES_MAX} accessibilityLabel="Notes" />
      <Text style={s.count}>{f.notes.length}/{NOTES_MAX}</Text>
    </>
  );
}

const hourlyPrice = (paise: number | undefined) => (paise ? rupees(paise) : "");

const s = StyleSheet.create({
  same: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  sameText: { fontSize: 16, fontWeight: "600", color: ui.text, flex: 1 },
  list: { gap: 10 },
  count: { fontSize: 13.5, color: ui.muted, textAlign: "right", marginTop: 4 }
});
