import React, { useEffect, useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { DataState } from "@/components/ui";
import { useRekhaPricing, useRekhaSlots } from "@/features/rekha/hooks/rekhaHooks";
import { formatMinutes, formatSlot, rupees } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { bookingTimeZone, MAX_HOURS, MIN_HOURS } from "@/features/rekha/validation/rekhaValidation";
import { datesFrom, HOURLY_TIMES, zoneNow } from "@/features/rekha/validation/schedule";
import { ui } from "@/theme/ui";
import { ActionButton, ChoiceCard, Heading, Notice, sharedStyles as c } from "./BookingUi";
import { ManualHospitalFields } from "./ManualHospitalFields";

const QUICK_HOURS = [2, 3, 4, 6, 8];

function HoursStepper({ value, onChange }: { value: number; onChange: (hours: number) => void }) {
  const step = (delta: number) => onChange(Math.min(MAX_HOURS, Math.max(MIN_HOURS, value + delta)));
  return (
    <View style={c.card}>
      <View style={s.stepper}>
        <Pressable onPress={() => step(-0.5)} disabled={value <= MIN_HOURS} accessibilityRole="button" accessibilityLabel="Fewer hours" style={[s.stepBtn, value <= MIN_HOURS && s.stepOff]}>
          <MaterialCommunityIcons name="minus" size={28} color={ui.primary} />
        </Pressable>
        <View style={s.hours}>
          <Text style={s.hoursNum} accessibilityLiveRegion="polite">{value}</Text>
          <Text style={s.hoursUnit}>{value === 1 ? "hour" : "hours"}</Text>
        </View>
        <Pressable onPress={() => step(0.5)} disabled={value >= MAX_HOURS} accessibilityRole="button" accessibilityLabel="More hours" style={[s.stepBtn, value >= MAX_HOURS && s.stepOff]}>
          <MaterialCommunityIcons name="plus" size={28} color={ui.primary} />
        </Pressable>
      </View>
      <View style={c.chips}>
        {QUICK_HOURS.map((h) => (
          <Pressable key={h} onPress={() => onChange(h)} accessibilityRole="button" accessibilityState={{ selected: value === h }} style={[c.chip, value === h && c.chipOn]}>
            <Text style={[c.chipText, value === h && c.chipTextOn]}>{h} h</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export function ScheduleStep() {
  const navigation = useNavigation<any>();
  const f = useBookingStore();
  const pricing = useRekhaPricing();
  const hospital = f.hospital;
  const manualHospital = f.manualHospital;
  const hourly = f.duration === "hourly";
  const pkg = f.duration === "half_day" || f.duration === "full_day";
  const hospitalVisit = f.serviceType === "hospital_visit";
  const showHospital = hospitalVisit || f.serviceType === "report_pickup";
  const instant = f.bookingMode === "instant";
  const zone = bookingTimeZone(f);
  const days = useMemo(() => datesFrom(zone, 14), [zone]);
  const today = days[0].iso;
  const nowTime = zoneNow(zone).time;
  const slots = useRekhaSlots({ hospitalId: pkg ? hospital?.id ?? "" : "", date: f.date, department: f.department, duration: pkg ? f.duration : "" });

  // Sensible defaults the patient can still change.
  useEffect(() => { if (!instant && (!f.date || f.date < today)) f.set({ date: today }); }, [instant, f.date, today]);
  useEffect(() => {
    if (!hospitalVisit || !hospital) return;
    if (pkg && !hospital.durations.some((d) => d.code === f.duration)) f.set({ duration: "" });
    else if (!f.duration && hospital.durations.length === 0) f.set({ duration: "hourly" });
  }, [hospitalVisit, hospital, pkg, f.duration]);
  useEffect(() => { if (hospital && pkg && !f.department && hospital.departments.length === 1) f.set({ department: hospital.departments[0] }); }, [hospital, pkg, f.department]);

  const packagePrice = (code: string) => (code === "half_day" ? pricing.data?.halfPaise : pricing.data?.fullPaise) ?? null;
  const hourlyFrom = pricing.data?.hourly.upToThreeDayPaise ?? null;

  return (
    <>
      {showHospital ? (
        <>
          <Heading hint={hospitalVisit ? undefined : "Optional: where the reports are collected."}>{hospitalVisit ? "Hospital" : "Hospital or lab (optional)"}</Heading>
          {!manualHospital ? <View style={[c.card, s.hospital]}>
            <MaterialCommunityIcons name="hospital-building" size={28} color={ui.primary} />
            <View style={s.flex}>
              <Text style={s.hospName}>{hospital?.name ?? "No hospital chosen"}</Text>
              <Text style={s.hospSub}>{hospital ? hospital.fullAddress : "Search the directory or enter a hospital address."}</Text>
            </View>
          </View> : <ManualHospitalFields hospital={manualHospital} onChange={(manualHospital) => f.set({ manualHospital })} />}
          <View style={s.gap}>
            <ActionButton title={hospital ? "Change hospital" : "Search hospitals"} icon="magnify" tone="outline" onPress={() => navigation.navigate("Hospitals")} />
            {manualHospital ? (
              <ActionButton title="Clear manual hospital" tone="outline" onPress={() => f.set({ manualHospital: null, duration: hospitalVisit && !instant ? "" : "hourly" })} />
            ) : (
              <ActionButton title="Enter hospital manually" icon="pencil-outline" tone="outline" onPress={() => f.set({ hospital: null, manualHospital: { name: "", address: { line1: "", city: "", state: "", pinCode: "" } }, department: "", duration: "hourly" })} />
            )}
            {hospital && !hospitalVisit ? <ActionButton title="Remove hospital" tone="outline" onPress={() => f.set({ hospital: null, department: "" })} /> : null}
          </View>
        </>
      ) : null}

      {hospitalVisit && hospital && !instant ? (
        <>
          <Heading>How long?</Heading>
          <View style={s.list}>
            {hospital.durations.map((d) => (
              <ChoiceCard key={d.code} title={d.label} sub={`Up to ${formatMinutes(d.minutes)}. One fixed price.`} selected={f.duration === d.code} onPress={() => f.set({ duration: d.code })} right={<Text style={s.price}>{rupees(packagePrice(d.code))}</Text>} />
            ))}
            <ChoiceCard title="By the hour" sub="Pick the hours you need. The final bill follows the actual time." selected={hourly} onPress={() => f.set({ duration: "hourly" })} right={hourlyFrom !== null ? <Text style={s.price}>{`from ${rupees(hourlyFrom)}/h`}</Text> : undefined} />
          </View>
        </>
      ) : null}

      {hourly ? (
        <>
          <Heading hint={`Between ${MIN_HOURS} and ${MAX_HOURS} hours.`}>How many hours?</Heading>
          <HoursStepper value={f.expectedHours} onChange={(expectedHours) => f.set({ expectedHours })} />
        </>
      ) : null}

      {hospital && (pkg || (hospitalVisit && hourly)) && hospital.departments.length > 0 ? (
        <>
          <Heading>{pkg ? "Department" : "Department (optional)"}</Heading>
          <View style={c.chips}>
            {hospital.departments.map((d) => (
              <Pressable key={d} onPress={() => f.set({ department: !pkg && f.department === d ? "" : d })} accessibilityRole="button" accessibilityState={{ selected: f.department === d }} style={[c.chip, f.department === d && c.chipOn]}>
                <Text style={[c.chipText, f.department === d && c.chipTextOn]}>{d}</Text>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}
      {hospital && pkg && hospital.departments.length === 0 ? <Notice tone="warn">This hospital has no departments open for Rekha right now.</Notice> : null}

      {instant ? (
        <Notice title="Starts now">Rekha will be arranged to start straight away once your payment is confirmed.</Notice>
      ) : f.duration ? (
        <>
          <Heading>Date</Heading>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.days}>
            {days.map((d) => {
              const on = f.date === d.iso;
              return (
                <Pressable key={d.iso} onPress={() => f.set({ date: d.iso })} accessibilityRole="button" accessibilityLabel={`${d.day} ${d.num} ${d.month}`} accessibilityState={{ selected: on }} style={[s.day, on && s.dayOn]}>
                  <Text style={[s.dayName, on && s.onText]}>{d.day}</Text>
                  <Text style={[s.dayNum, on && s.onText]}>{d.num}</Text>
                  <Text style={[s.dayName, on && s.onText]}>{d.month}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Heading hint={pkg ? "Times are in the hospital's local time." : "Choose when Rekha should start."}>{pkg ? "Hospital arrival time" : "Start time"}</Heading>
          {pkg ? (
            !f.department || !f.date ? (
              <Text style={c.body}>Choose a department and date to see open times.</Text>
            ) : (
              <DataState loading={slots.isLoading} error={slots.isError} empty={(slots.data?.length ?? 0) === 0} emptyMessage="No times are open on this date. Try another day." onRetry={() => slots.refetch()}>
                <View style={s.times}>
                  {slots.data?.map((t) => {
                    const on = f.time === t.start && f.offsetMinutes === t.offsetMinutes;
                    const full = t.remaining <= 0;
                    return (
                      <Pressable key={`${t.start}@${t.offsetMinutes}`} disabled={full} onPress={() => f.set({ time: t.start, offsetMinutes: t.offsetMinutes })} accessibilityRole="button" accessibilityState={{ selected: on, disabled: full }} style={[s.time, on && s.timeOn, full && s.timeOff]}>
                        <Text style={[s.timeText, on && s.timeTextOn]}>{formatSlot(t.start)}</Text>
                        <Text style={s.timeSub}>{full ? "Full" : t.remaining <= 3 ? `${t.remaining} left` : " "}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </DataState>
            )
          ) : (
            <View style={s.times}>
              {HOURLY_TIMES.map((t) => {
                const on = f.time === t;
                const past = f.date === today && t <= nowTime;
                return (
                  <Pressable key={t} disabled={past} onPress={() => f.set({ time: t })} accessibilityRole="button" accessibilityState={{ selected: on, disabled: past }} style={[s.time, on && s.timeOn, past && s.timeOff]}>
                    <Text style={[s.timeText, on && s.timeTextOn]}>{formatSlot(t)}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </>
      ) : null}
    </>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 10, marginTop: 10 },
  list: { gap: 10 },
  hospital: { flexDirection: "row", alignItems: "center", gap: 12 },
  hospName: { fontSize: 18, fontWeight: "800", color: ui.text },
  hospSub: { fontSize: 14.5, lineHeight: 20, color: ui.textSoft, marginTop: 2 },
  price: { fontSize: 17, fontWeight: "800", color: ui.text },
  stepper: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  stepBtn: { width: 56, height: 56, borderRadius: 28, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center" },
  stepOff: { opacity: 0.4 },
  hours: { alignItems: "center" },
  hoursNum: { fontSize: 40, fontWeight: "800", color: ui.text },
  hoursUnit: { fontSize: 16, color: ui.textSoft, fontWeight: "600" },
  days: { gap: 10, paddingVertical: 2 },
  day: { width: 74, paddingVertical: 10, borderRadius: 18, backgroundColor: ui.card, borderWidth: 1, borderColor: ui.border, alignItems: "center" },
  dayOn: { backgroundColor: ui.navy, borderColor: ui.navy },
  dayName: { fontSize: 13, fontWeight: "700", color: ui.textSoft },
  dayNum: { fontSize: 24, fontWeight: "800", color: ui.text, marginVertical: 1 },
  onText: { color: ui.card },
  times: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  time: { width: "31%", flexGrow: 1, minHeight: 56, borderRadius: 16, backgroundColor: ui.card, borderWidth: 1, borderColor: ui.border, alignItems: "center", justifyContent: "center", paddingVertical: 6 },
  timeOn: { backgroundColor: ui.primaryTint, borderColor: ui.primary, borderWidth: 1.5 },
  timeOff: { backgroundColor: ui.grey, opacity: 0.55 },
  timeText: { fontSize: 16, fontWeight: "700", color: ui.text },
  timeTextOn: { color: ui.primary },
  timeSub: { fontSize: 12.5, color: ui.amber, fontWeight: "700" }
});
