import { useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useNavigation } from "@react-navigation/native";
import { Avatar, Card, Chip, SectionTitle } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { useCreateRekhaBooking, useRekhaHospitals, useRekhaPatients, useRekhaPricing, useRekhaSlots } from "@/features/rekha/hooks/rekhaHooks";
import { formatSlot, rupees, upcomingDates } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { TileTone, ui } from "@/theme/ui";
import { validateBooking } from "@/features/rekha/validation/rekhaValidation";

const tones: TileTone[] = ["indigo", "teal", "blue", "pink"];
const does = ["Picks you up at home", "OPD card & queue", "Billing & pharmacy", "Drops you back home", "Updates to family", "Stays through the visit"];
const travelModes = [["cab", "Cab"], ["auto", "Auto"], ["ambulance", "Ambulance"], ["own_vehicle", "Own vehicle"]] as const;
const initials = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

export function BookRekhaScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const { enabled: canBook } = usePatientScope();
  const [bookingError, setBookingError] = useState("");
  const b = useBookingStore();
  const directory = useRekhaHospitals();
  const hospital = b.hospital && directory.data
    ? directory.data.find(({ id }) => id === b.hospital?.id) ?? null
    : b.hospital;
  const patients = useRekhaPatients();
  const pricing = useRekhaPricing();
  const create = useCreateRekhaBooking();
  const days = useMemo(() => upcomingDates(7), []);
  const slots = useRekhaSlots({ hospitalId: hospital?.id ?? "", date: b.date, department: b.department, duration: b.duration });

  // Someone booking only for themselves should not have to tap to choose.
  const onlyPatient = patients.data?.length === 1 ? patients.data[0].id : "";
  useEffect(() => { if (onlyPatient && !b.patientId) b.set({ patientId: onlyPatient }); }, [onlyPatient, b.patientId]);

  const priceOf = (code: string) => (code === "half_day" ? pricing.data?.halfPaise : code === "full_day" ? pricing.data?.fullPaise : null) ?? null;
  const total = b.duration ? priceOf(b.duration) : null;

  const draft = {
    patientId: b.patientId, hospitalId: hospital?.id ?? "", department: b.department,
    date: b.date, slotStart: b.time, offsetMinutes: b.offsetMinutes, duration: b.duration || undefined,
    notes: b.notes, pickupAddress: b.pickupAddress, dropAddress: b.dropSame ? b.pickupAddress : b.dropAddress,
    preferredTravelMode: b.travelMode,
  };
  const selectedSlot = slots.data?.some((slot) => slot.start === b.time && slot.offsetMinutes === b.offsetMinutes && slot.remaining > 0)
    && !slots.isError;
  const reason = !canBook ? "Sign in with a patient account to book." :
    hospital && !hospital.departments.length ? "Choose a hospital with an open department." :
    hospital && !hospital.durations.length ? "Choose a hospital with visit lengths available." :
    b.department && hospital && !hospital.departments.includes(b.department) ? "Choose an available department." :
    b.duration && hospital && !hospital.durations.some(({ code }) => code === b.duration) ? "Choose an available visit length." :
    validateBooking(draft) ?? (!selectedSlot ? "Choose an available arrival time." : null);

  const chooseHospital = () => navigation.navigate("Hospitals");

  async function next() {
    if (reason || !draft.duration || create.isPending) return;
    setBookingError("");
    try {
      const booking = await create.mutateAsync({ ...draft, duration: draft.duration });
      navigation.navigate("RekhaPayment", { bookingId: booking.id });
    } catch (error) {
      setBookingError(error instanceof Error && error.message ? error.message : "Could not book the visit. Please try again.");
    }
  }

  return (
    <Screen
      header={<TopBar title="Book a Rekha" subtitle="Helper meets you at the hospital" />}
      footer={!hospital ? (
        <PrimaryButton title="Choose a hospital" onPress={chooseHospital} />
      ) : (
        <View style={styles.footer}>
          {!!bookingError && <Text style={styles.error} accessibilityRole="alert">{bookingError}</Text>}
          {reason ? <Text style={styles.footerHint} accessibilityLiveRegion="polite">{reason}</Text> : null}
          <View style={styles.footerRow}>
            {!reason && total !== null && (
              <View style={styles.amount}>
                <Text style={styles.offerNote}>Estimated total</Text>
                <Text style={styles.price}>{rupees(total)}</Text>
              </View>
            )}
            <PrimaryButton title={create.isPending ? "Booking…" : "Continue to payment"} onPress={next}
              disabled={!!reason || create.isPending} style={styles.continueButton} />
          </View>
        </View>
      )}
    >
      <PrimaryButton title="Hourly visits, report pickup and park walks" onPress={() => navigation.navigate("RekhaHourlyBooking")} style={{ marginBottom: 16 }} />
      <LinearGradient colors={[ui.primary, ui.navy]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.heroTitle}>WHAT REKHA DOES</Text>
        <View style={styles.heroGrid}>
          {does.map((d) => (
            <Text key={d} style={styles.heroItem}>✓ {d}</Text>
          ))}
        </View>
        <Text style={styles.heroNote}>Non-medical help only · police-verified · trained</Text>
      </LinearGradient>

      <SectionTitle>Hospital</SectionTitle>
      <Card style={styles.hospital}>
        <MaterialCommunityIcons name="hospital-box-outline" size={26} color={ui.primary} />
        <View style={{ flex: 1 }}>
          <Text style={styles.hospName}>{hospital?.name ?? "Choose your hospital"}</Text>
          <Text style={styles.hospSub}>{hospital ? hospital.fullAddress : "Browse hospitals that offer Rekha visits."}</Text>
        </View>
        {hospital && <Pressable onPress={chooseHospital} accessibilityRole="button" accessibilityLabel="Change hospital" style={styles.changeButton}>
          <Text style={styles.change}>Change</Text>
        </Pressable>}
      </Card>

      {hospital && (
        <>
          <SectionTitle>Who is the visit for?</SectionTitle>
          <DataState loading={patients.isLoading} error={patients.isError} empty={(patients.data?.length ?? 0) === 0} emptyMessage="No one is available to book for on this account." onRetry={() => patients.refetch()}>
            <View style={styles.members}>
              {patients.data?.map((m, i) => (
                <Pressable key={m.id} onPress={() => b.set({ patientId: m.id })} style={{ alignItems: "center", gap: 6 }} accessibilityRole="button">
                  <Avatar letter={initials(m.name)} tone={tones[i % 4]} size={64} selected={b.patientId === m.id} />
                  <Text style={styles.memberName}>{m.name.split(" ")[0]}</Text>
                </Pressable>
              ))}
            </View>
          </DataState>

          <SectionTitle>Department</SectionTitle>
          <DataState empty={hospital.departments.length === 0} emptyMessage="This hospital has no departments open for Rekha.">
            <View style={styles.chips}>
              {hospital.departments.map((d) => <Chip key={d} label={d} selected={b.department === d} onPress={() => b.set({ department: d })} />)}
            </View>
          </DataState>

          <SectionTitle>Duration</SectionTitle>
          <DataState empty={hospital.durations.length === 0} emptyMessage="This hospital has not set up visit lengths yet.">
            {hospital.durations.map((o) => {
              const on = b.duration === o.code;
              return (
                <Pressable key={o.code} onPress={() => b.set({ duration: o.code })} style={[styles.dur, on && styles.durOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
                  <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.durTitle}>{o.label}</Text>
                    <Text style={styles.durSub}>Up to {Math.round(o.minutes / 60)} h</Text>
                  </View>
                  {priceOf(o.code) !== null && <Text style={styles.durPrice}>{rupees(priceOf(o.code))}</Text>}
                </Pressable>
              );
            })}
          </DataState>

          <SectionTitle>Date</SectionTitle>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={styles.days}>
            {days.map((d) => {
              const on = b.date === d.iso;
              return (
                <Pressable key={d.iso} onPress={() => b.set({ date: d.iso })} style={[styles.day, on && styles.dayOn]} accessibilityRole="button">
                  <Text style={[styles.dayName, on && { color: ui.card }]}>{d.day}</Text>
                  <Text style={[styles.dayNum, on && { color: ui.card }]}>{d.num}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <SectionTitle>Hospital arrival time</SectionTitle>
          {!b.date || !b.department || !b.duration ? (
            <Text style={styles.hint}>Choose a department, duration and date to see open times.</Text>
          ) : (
            <DataState loading={slots.isLoading} error={slots.isError} empty={(slots.data?.length ?? 0) === 0} emptyMessage="No times are open on this date. Try another day." onRetry={() => slots.refetch()}>
              <View style={styles.times}>
                {slots.data?.map((t) => {
                  const on = b.time === t.start && b.offsetMinutes === t.offsetMinutes;
                  return (
                    <Pressable key={`${t.start}@${t.offsetMinutes}`} onPress={() => b.set({ time: t.start, offsetMinutes: t.offsetMinutes })} style={[styles.time, on && styles.timeOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                      <Text style={styles.timeText}>{formatSlot(t.start)}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </DataState>
          )}
          <SectionTitle>Home pick-up & drop</SectionTitle>
          <Card style={styles.home}>
            <Text style={styles.homeNote}>Your Rekha helper collects you from home, stays with you at the hospital, and drops you back home.</Text>
            <Text style={styles.fieldLabel}>Pick-up address</Text>
            <TextInput value={b.pickupAddress} onChangeText={(pickupAddress) => b.set({ pickupAddress })} placeholder="House no., street, area, city" placeholderTextColor={ui.muted}
              style={styles.addressInput} multiline accessibilityLabel="Pick-up address" />
            <Pressable onPress={() => b.set({ dropSame: !b.dropSame })} style={styles.sameRow} accessibilityRole="checkbox" accessibilityState={{ checked: b.dropSame }}>
              <MaterialCommunityIcons name={b.dropSame ? "checkbox-marked" : "checkbox-blank-outline"} size={24} color={ui.primary} />
              <Text style={styles.sameText}>Drop me back at the same address</Text>
            </Pressable>
            {!b.dropSame && (
              <>
                <Text style={styles.fieldLabel}>Drop address</Text>
                <TextInput value={b.dropAddress} onChangeText={(dropAddress) => b.set({ dropAddress })} placeholder="Where should Rekha drop you?" placeholderTextColor={ui.muted}
                  style={styles.addressInput} multiline accessibilityLabel="Drop address" />
              </>
            )}
            <Text style={styles.fieldLabel}>Travel (optional)</Text>
            <View style={styles.chips}>
              {travelModes.map(([code, label]) => <Chip key={code} label={label} selected={b.travelMode === code} onPress={() => b.set({ travelMode: b.travelMode === code ? "" : code })} />)}
            </View>
          </Card>

          <SectionTitle>Anything Rekha should know? (optional)</SectionTitle>
          <TextInput
            value={b.notes}
            onChangeText={(notes) => b.set({ notes })}
            placeholder="e.g. Uses a walker, needs wheelchair from gate…"
            placeholderTextColor={ui.muted}
            style={styles.notes}
            multiline
          />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { gap: 8 },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  amount: { flexShrink: 0 },
  continueButton: { flex: 1 },
  footerHint: { fontSize: 13.5, lineHeight: 19, color: ui.textSoft },
  error: { fontSize: 13.5, lineHeight: 19, color: ui.red },
  price: { fontSize: 24, fontWeight: "800", color: ui.text },
  offerNote: { fontSize: 12.5, color: ui.primary, fontWeight: "500" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hint: { fontSize: 13.5, color: ui.muted },
  hero: { borderRadius: 20, padding: 18, marginBottom: 8 },
  heroTitle: { color: "#DDF7F4", fontSize: 12.5, fontWeight: "800", letterSpacing: 0.3 },
  heroGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 10, rowGap: 8 },
  heroItem: { width: "50%", color: "#fff", fontSize: 14, fontWeight: "700", paddingRight: 6 },
  heroNote: { color: "#CDEFEC", fontSize: 12.5, marginTop: 10 },
  members: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 2 },
  memberName: { fontSize: 13.5, color: ui.text, fontWeight: "500" },
  hospital: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  hospName: { fontSize: 16, fontWeight: "700", color: ui.text },
  hospSub: { fontSize: 12.5, color: ui.muted, marginTop: 1 },
  changeButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 4 },
  change: { fontSize: 14.5, fontWeight: "800", color: ui.primary },
  days: { paddingHorizontal: 16, gap: 8 },
  day: { width: 72, paddingVertical: 10, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, alignItems: "center" },
  dayOn: { backgroundColor: ui.navy, borderColor: ui.navy },
  dayName: { fontSize: 11.5, fontWeight: "600", color: ui.textSoft },
  dayNum: { fontSize: 22, fontWeight: "800", color: ui.text, marginVertical: 1 },
  daySlots: { fontSize: 11.5, fontWeight: "600" },
  times: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  time: { width: "31.8%", height: 44, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, alignItems: "center", justifyContent: "center" },
  timeOn: { backgroundColor: ui.primaryTint, borderColor: ui.primary, borderWidth: 1.5 },
  timeOff: { backgroundColor: "#EEF1F7" },
  timeText: { fontSize: 15, fontWeight: "600", color: ui.text },
  dur: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, marginBottom: 10 },
  durOn: { backgroundColor: "#F1F6FE", borderColor: ui.primary, borderWidth: 1.5 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "#C5CEDF", alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: ui.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: ui.primary },
  durTitle: { fontSize: 16, fontWeight: "700", color: ui.text },
  durSub: { fontSize: 12.5, color: ui.muted, marginTop: 1 },
  durPrice: { fontSize: 16, fontWeight: "800", color: ui.text },
  home: { padding: 14, gap: 10 },
  homeNote: { fontSize: 13.5, lineHeight: 19, color: ui.textSoft },
  fieldLabel: { fontSize: 12.5, fontWeight: "800", color: ui.primary, textTransform: "uppercase" },
  addressInput: { minHeight: 56, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14.5, color: ui.text, textAlignVertical: "top" },
  sameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  sameText: { fontSize: 14.5, color: ui.text, fontWeight: "600" },
  notes: { minHeight: 56, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, paddingHorizontal: 14, paddingVertical: 14, fontSize: 14, color: ui.text }
});
