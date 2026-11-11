import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Avatar, Card, PageHeader, Pill, PrimaryButton, Screen, SectionLabel, Toggle, type IconName } from "@/components/ui";
import { colors } from "@/theme/colors";

type Mode = "voice" | "video" | "chat";
const modes: { id: Mode; label: string; icon: IconName; cta: string; cta2: IconName }[] = [
  { id: "voice", label: "Voice", icon: "phone-outline", cta: "Call now", cta2: "phone-outline" },
  { id: "video", label: "Video", icon: "video-outline", cta: "Video call now", cta2: "video-outline" },
  { id: "chat", label: "Chat", icon: "message-text-outline", cta: "Start chat", cta2: "message-text-outline" }
];

const doctors = [
  { initials: "NJ", name: "Dr. Neha Jain", sub: "MBBS, MD Medicine · 9 yrs · ★ 4.9", online: true, bg: "#E1F5EA", fg: colors.success },
  { initials: "AK", name: "Dr. Arjun Khanna", sub: "MBBS, Family medicine · 6 yrs · ★ 4.8", online: true, bg: "#E6EEFC", fg: colors.primary },
  { initials: "RS", name: "Dr. Ritu Singh", sub: "MD Paediatrics · 11 yrs · ★ 4.9", online: false, eta: "In 10 min", bg: "#EEE9FB", fg: colors.purple }
];

export function CareScreen() {
  const [mode, setMode] = useState<Mode>("voice");
  const [share, setShare] = useState(true);
  const current = modes.find((m) => m.id === mode)!;

  return (
    <Screen
      footer={
        <View style={styles.footerRow}>
          <View>
            <Text style={styles.price}>₹50</Text>
            <Text style={styles.priceSub}>5 min · then ₹10/min</Text>
          </View>
          <PrimaryButton
            variant="green"
            icon={current.cta2}
            label={current.cta}
            style={{ flex: 1 }}
            height={54}
            onPress={() => Alert.alert("OejaCare", "Doctor calls are not connected in this prototype.")}
          />
        </View>
      }
    >
      <PageHeader title="OejaCare" subtitle="Talk to a doctor · ₹50 for 5 min" />

      <LinearGradient colors={["#22A062", "#168650"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTag}>DOCTOR AVAILABLE NOW</Text>
          <Text style={styles.heroTitle}>Connect in under 2 minutes</Text>
          <Text style={styles.heroSub}>Hindi / English · prescription if needed</Text>
        </View>
        <View style={styles.heroIcon}>
          <MaterialCommunityIcons name="stethoscope" size={34} color="#fff" />
        </View>
      </LinearGradient>

      <SectionLabel>How do you want to talk?</SectionLabel>
      <View style={styles.modes}>
        {modes.map((m) => {
          const on = m.id === mode;
          return (
            <Pressable key={m.id} onPress={() => setMode(m.id)} style={[styles.mode, on && styles.modeOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
              <MaterialCommunityIcons name={m.icon} size={26} color={on ? colors.success : colors.primary} />
              <Text style={styles.modeText}>{m.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionLabel>Doctors online</SectionLabel>
      <Card divided>
        {doctors.map((d) => (
          <View key={d.name} style={styles.doc}>
            <Avatar letter={d.initials} bg={d.bg} fg={d.fg} size={50} />
            <View style={{ flex: 1 }}>
              <Text style={styles.docName}>{d.name}</Text>
              <Text style={styles.docSub} numberOfLines={1}>{d.sub}</Text>
            </View>
            {d.online ? (
              <Pill label="● Online" bg={colors.successLight} color={colors.success} size={12.5} />
            ) : (
              <Pill label={d.eta ?? ""} bg="#EDF0F6" color={colors.slate} size={12.5} />
            )}
          </View>
        ))}
      </Card>

      <Card style={styles.shareCard}>
        <Toggle value={share} onChange={setShare} label="Share latest report" />
        <View style={{ flex: 1 }}>
          <Text style={styles.shareTitle}>Share Ramesh's latest report</Text>
          <Text style={styles.shareSub}>Doctor sees it only during this call</Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", borderRadius: 20, padding: 18, gap: 12 },
  heroTag: { fontSize: 12, fontWeight: "800", letterSpacing: 0.3, color: "rgba(255,255,255,0.9)" },
  heroTitle: { fontSize: 24, lineHeight: 29, fontWeight: "800", color: "#fff", marginTop: 6 },
  heroSub: { fontSize: 12.5, color: "rgba(255,255,255,0.9)", marginTop: 8 },
  heroIcon: { width: 66, height: 66, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  modes: { flexDirection: "row", gap: 10 },
  mode: { flex: 1, height: 76, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", gap: 6 },
  modeOn: { borderWidth: 2, borderColor: colors.primary, backgroundColor: "#F2F7FE" },
  modeText: { fontSize: 15, fontWeight: "700", color: colors.text },
  doc: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 13 },
  docName: { fontSize: 16, fontWeight: "800", color: colors.text },
  docSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  shareCard: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, marginTop: 14 },
  shareTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
  shareSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  footerRow: { flexDirection: "row", alignItems: "center", gap: 16 },
  price: { fontSize: 24, fontWeight: "800", color: colors.text },
  priceSub: { fontSize: 13, fontWeight: "700", color: colors.primary, marginTop: 1 }
});
