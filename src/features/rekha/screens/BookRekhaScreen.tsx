import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { Avatar, Card, SectionTitle } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { demoDays, demoTimes } from "@/features/rekha/services/rekhaService";
import { DURATION_FEE, useBookingStore } from "@/features/rekha/store/bookingStore";
import { useFamilyStore } from "@/features/profile/store/familyStore";
import { TileTone, ui } from "@/theme/ui";
import { validateBooking } from "@/features/rekha/validation/rekhaValidation";
import { Alert } from "react-native";

const tones: TileTone[] = ["indigo", "teal", "blue", "pink"];
const does = ["Meets at the gate", "OPD card & queue", "Billing & pharmacy", "Updates to family"];

export function BookRekhaScreen() {
  const navigation = useNavigation<any>();
  const members = useFamilyStore((s) => s.members);
  const b = useBookingStore();

  function next() {
    const error = validateBooking({ memberId: b.memberId, hospital: b.hospital, date: b.date, arrivalTime: b.time });
    if (error) return Alert.alert("Almost there", error);
    navigation.navigate("RekhaPayment");
  }

  return (
    <Screen
      header={<TopBar title="Book a Rekha" subtitle="Helper meets you at the hospital" />}
      footer={
        <View style={styles.footer}>
          <View>
            <Text style={styles.price}>₹{DURATION_FEE[b.duration]}</Text>
            <Text style={styles.offerNote}>Offer applied at checkout</Text>
          </View>
          <PrimaryButton title="Continue" onPress={next} style={{ flex: 1, marginLeft: 20 }} />
        </View>
      }
    >
      <LinearGradient colors={["#12958E", "#16A79F"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.heroTitle}>WHAT REKHA DOES</Text>
        <View style={styles.heroGrid}>
          {does.map((d) => (
            <Text key={d} style={styles.heroItem}>✓ {d}</Text>
          ))}
        </View>
        <Text style={styles.heroNote}>Non-medical help only · police-verified · trained</Text>
      </LinearGradient>

      <SectionTitle>Who is the visit for?</SectionTitle>
      <View style={styles.members}>
        {members.map((m, i) => (
          <Pressable key={m.id} onPress={() => b.set({ memberId: m.id })} style={{ alignItems: "center", gap: 6 }} accessibilityRole="button">
            <Avatar letter={m.initials} tone={tones[i % 4]} size={64} selected={b.memberId === m.id} />
            <Text style={styles.memberName}>{m.name.split(" ")[0]}</Text>
          </Pressable>
        ))}
      </View>

      <SectionTitle>Hospital</SectionTitle>
      <Card style={styles.hospital}>
        <MaterialCommunityIcons name="hospital-box-outline" size={26} color="#12948E" />
        <View style={{ flex: 1 }}>
          <Text style={styles.hospName}>{b.hospital}</Text>
          <Text style={styles.hospSub}>{b.hospitalDetail}</Text>
        </View>
        <Pressable onPress={() => navigation.navigate("Hospitals")} accessibilityRole="button">
          <Text style={styles.change}>Change</Text>
        </Pressable>
      </Card>

      <SectionTitle>Date</SectionTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={styles.days}>
        {demoDays.map((d) => {
          const full = d.slots === 0;
          const on = b.date === d.date;
          return (
            <Pressable key={d.date} disabled={full} onPress={() => b.set({ date: d.date, dateLabel: d.dateLabel })} style={[styles.day, on && styles.dayOn, full && { opacity: 0.6 }]} accessibilityRole="button">
              <Text style={[styles.dayName, on && { color: "#fff" }]}>{d.day}</Text>
              <Text style={[styles.dayNum, on && { color: "#fff" }]}>{d.date}</Text>
              <Text style={[styles.daySlots, { color: on ? "#fff" : full ? ui.muted : ui.green }]}>{full ? "Full" : `${d.slots} slots`}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionTitle>Reach the gate at</SectionTitle>
      <View style={styles.times}>
        {demoTimes.map((t) => {
          const on = b.time === t.time;
          return (
            <Pressable key={t.time} disabled={!t.available} onPress={() => b.set({ time: t.time })} style={[styles.time, on && styles.timeOn, !t.available && styles.timeOff]} accessibilityRole="button">
              <Text style={[styles.timeText, !t.available && { color: ui.muted, textDecorationLine: "line-through" }]}>{t.time}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionTitle>Duration</SectionTitle>
      {([
        { key: "half-day", title: "Half day · up to 4 h", sub: "Most OPD visits" },
        { key: "full-day", title: "Full day · up to 8 h", sub: "Tests + follow-up same day" }
      ] as const).map((o) => {
        const on = b.duration === o.key;
        return (
          <Pressable key={o.key} onPress={() => b.set({ duration: o.key })} style={[styles.dur, on && styles.durOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
            <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
            <View style={{ flex: 1 }}>
              <Text style={styles.durTitle}>{o.title}</Text>
              <Text style={styles.durSub}>{o.sub}</Text>
            </View>
            <Text style={styles.durPrice}>₹{DURATION_FEE[o.key]}</Text>
          </Pressable>
        );
      })}

      <SectionTitle>Anything Rekha should know? (optional)</SectionTitle>
      <TextInput
        value={b.notes}
        onChangeText={(notes) => b.set({ notes })}
        placeholder="e.g. Uses a walker, needs wheelchair from gate…"
        placeholderTextColor={ui.muted}
        style={styles.notes}
        multiline
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  footer: { flexDirection: "row", alignItems: "center" },
  price: { fontSize: 24, fontWeight: "800", color: ui.text },
  offerNote: { fontSize: 12.5, color: ui.primary, fontWeight: "500" },
  hero: { borderRadius: 20, padding: 16 },
  heroTitle: { color: "#DDF7F4", fontSize: 12.5, fontWeight: "800", letterSpacing: 0.3 },
  heroGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 10, rowGap: 8 },
  heroItem: { width: "50%", color: "#fff", fontSize: 15, fontWeight: "700" },
  heroNote: { color: "#CDEFEC", fontSize: 12.5, marginTop: 10 },
  members: { flexDirection: "row", justifyContent: "space-between", paddingHorizontal: 2 },
  memberName: { fontSize: 13.5, color: ui.text, fontWeight: "500" },
  hospital: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14 },
  hospName: { fontSize: 16, fontWeight: "700", color: ui.text },
  hospSub: { fontSize: 12.5, color: ui.muted, marginTop: 1 },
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
  notes: { minHeight: 56, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, paddingHorizontal: 14, paddingVertical: 14, fontSize: 14, color: ui.text }
});
