import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Card, IconTile, Pill, Toggle, type IconName } from "@/components/ui";
import { colors } from "@/theme/colors";

const TEAL_SOFT = "#DDF3EF";

export function PartnerScreen() {
  const insets = useSafeAreaInsets();
  const [onDuty, setOnDuty] = useState(true);
  const [step, setStep] = useState(0);

  const actions: { icon: IconName; label: string; danger?: boolean; onPress: () => void }[] = [
    { icon: "check", label: "Next step", onPress: () => { setStep((s) => s + 1); Alert.alert("Step recorded", `Step ${step + 1} marked done.`); } },
    { icon: "camera-outline", label: "Add photo", onPress: () => Alert.alert("Add photo", "Secure upload is not connected in this prototype.") },
    { icon: "phone-outline", label: "Call family", onPress: () => Alert.alert("Call family", "Calling needs a verified integration.") },
    { icon: "alert-outline", label: "Help", danger: true, onPress: () => Alert.alert("Help", "Support has been notified. Never give medical advice.") }
  ];

  return (
    <View style={styles.flex}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <LinearGradient colors={["#0B5C63", "#0F8A8B"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 18 }]}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>REKHA PARTNER</Text>
              <Text style={styles.hi}>Hi Pooja 👋</Text>
            </View>
            <View style={styles.duty}>
              <Text style={styles.dutyText}>{onDuty ? "On duty" : "Off duty"}</Text>
              <Toggle value={onDuty} onChange={setOnDuty} label="On duty" />
            </View>
          </View>
          <View style={styles.stats}>
            {[
              ["Today", "₹620"],
              ["Visits", "2"],
              ["Rating", "4.8 ★"]
            ].map(([k, v]) => (
              <View key={k} style={styles.stat}>
                <Text style={styles.statLabel}>{k}</Text>
                <Text style={styles.statValue}>{v}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Text style={styles.label}>Now</Text>
          <Card style={styles.now}>
            <View style={styles.nowTop}>
              <Text style={styles.patient}>Ramesh Sharma, 66</Text>
              <Pill label="In progress" bg="#E6EEFC" color={colors.primary} />
            </View>
            <Text style={styles.patientSub}>AIIMS Cardiology · uses a walker</Text>
            <View style={styles.grid}>
              {actions.map((a) => (
                <Pressable
                  key={a.label}
                  onPress={a.onPress}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.action, { backgroundColor: a.danger ? "#FCE9E9" : "#E7EFFC" }, pressed && { opacity: 0.8 }]}
                >
                  <MaterialCommunityIcons name={a.icon} size={20} color={a.danger ? "#C62F2F" : colors.primary} />
                  <Text style={[styles.actionText, { color: a.danger ? "#C62F2F" : colors.primary }]}>{a.label}</Text>
                </Pressable>
              ))}
            </View>
          </Card>

          <Text style={[styles.label, { marginTop: 22 }]}>Next</Text>
          <Card style={styles.next}>
            <IconTile icon="clock-outline" bg={TEAL_SOFT} fg={colors.teal} size={46} radius={14} />
            <View style={{ flex: 1 }}>
              <Text style={styles.nextTitle}>2:30 PM · Safdarjung</Text>
              <Text style={styles.nextSub}>Kamla Devi, 72 · Ortho OPD</Text>
            </View>
            <Pill label="Accepted" bg="#EDF0F6" color={colors.slate} />
          </Card>

          <View style={styles.warn}>
            <MaterialCommunityIcons name="shield-outline" size={22} color={colors.warning} />
            <Text style={styles.warnText}>You can't see patient reports. Never give medical advice — use "Help" for anything clinical.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  hero: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, paddingHorizontal: 16, paddingBottom: 18 },
  heroTop: { flexDirection: "row", alignItems: "center" },
  eyebrow: { fontSize: 12.5, fontWeight: "700", letterSpacing: 0.4, color: "rgba(255,255,255,0.8)" },
  hi: { fontSize: 25, fontWeight: "800", color: "#fff", marginTop: 3 },
  duty: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 999, paddingLeft: 16, paddingRight: 10, paddingVertical: 8 },
  dutyText: { fontSize: 14, fontWeight: "700", color: "#fff" },
  stats: { flexDirection: "row", gap: 9, marginTop: 20 },
  stat: { flex: 1, backgroundColor: "rgba(255,255,255,0.17)", borderRadius: 16, padding: 14 },
  statLabel: { fontSize: 12.5, color: "rgba(255,255,255,0.8)" },
  statValue: { fontSize: 23, fontWeight: "800", color: "#fff", marginTop: 4 },
  body: { paddingHorizontal: 16, paddingTop: 22 },
  label: { fontSize: 15, fontWeight: "700", color: colors.slate, marginBottom: 10 },
  now: { padding: 16 },
  nowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  patient: { fontSize: 17, fontWeight: "800", color: colors.text },
  patientSub: { fontSize: 13, color: colors.muted, marginTop: 5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  action: { width: "48.6%", height: 42, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  actionText: { fontSize: 15, fontWeight: "800" },
  next: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
  nextTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  nextSub: { fontSize: 13, color: colors.muted, marginTop: 3 },
  warn: { flexDirection: "row", gap: 12, alignItems: "flex-start", backgroundColor: colors.amberBg, borderRadius: 16, padding: 16, marginTop: 20 },
  warnText: { flex: 1, fontSize: 14, lineHeight: 21, color: colors.amberText }
});
