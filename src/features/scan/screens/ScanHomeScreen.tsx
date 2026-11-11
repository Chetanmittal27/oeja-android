import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { Card, Chevron, ListRow, Pill, SectionTitle } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { demoScanCases, scanTypes } from "@/features/scan/services/scanService";
import { useScanStore } from "@/features/scan/store/scanStore";
import { ui } from "@/theme/ui";

export function ScanHomeScreen() {
  const navigation = useNavigation<any>();
  const { scanType, set } = useScanStore();

  const options = [
    { icon: "tray-arrow-up", tone: "blue", title: "Upload DICOM files", sub: "From phone or Google Drive (.dcm, .zip)" },
    { icon: "disc", tone: "indigo", title: "I have a CD", sub: "Use a laptop at oeja.in/upload or Rekha p…" },
    { icon: "camera-outline", tone: "amber", title: "Only the film / report", sub: "Photo accepted for report review only" }
  ] as const;

  return (
    <Screen header={<TopBar title="OejaScan" subtitle="Second opinion from a senior radiologist" />}>
      <LinearGradient colors={["#112463", "#2A5CAA"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.heroTitle}>Report in 24 hours,{"\n"}signed by an MD radiologist</Text>
        <Text style={styles.heroTags}>✓ AI-assisted   ✓ NMC registered   ✓ Private</Text>
      </LinearGradient>

      <SectionTitle>Choose scan type</SectionTitle>
      <View style={styles.types}>
        {scanTypes.map((t) => {
          const on = scanType === t.type;
          return (
            <Pressable key={t.type} onPress={() => set({ scanType: t.type })} style={[styles.type, on && styles.typeOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={styles.typeTitle}>{t.type}</Text>
              <Text style={styles.typeSub}>{t.price}</Text>
            </Pressable>
          );
        })}
      </View>

      <SectionTitle>How do you have the scan?</SectionTitle>
      <Card>
        {options.map((o, i) => (
          <ListRow key={o.title} first={i === 0} icon={o.icon} tone={o.tone} title={o.title} sub={o.sub} onPress={() => navigation.navigate("ScanUpload")} trailing={<Chevron />} />
        ))}
      </Card>

      <SectionTitle>Your cases</SectionTitle>
      <Card>
        {demoScanCases.map((c, i) => {
          const ready = c.status === "Ready";
          return (
            <ListRow
              key={c.id}
              first={i === 0}
              icon={ready ? "check" : "clock-outline"}
              tone={ready ? "green" : "blue"}
              title={`${c.title} · ${c.member}`}
              sub={`${c.id} · ${c.detail}`}
              onPress={() => navigation.navigate(ready ? "ScanReport" : "ScanStatus")}
              trailing={<Pill label={c.status} tone={ready ? "green" : "blue"} style={styles.status} />}
            />
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 20, paddingHorizontal: 20, paddingVertical: 20 },
  heroTitle: { color: "#fff", fontSize: 22, fontWeight: "800", lineHeight: 28, letterSpacing: -0.3 },
  heroTags: { color: "#E7EEFB", fontSize: 14, marginTop: 12, fontWeight: "500" },
  types: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  type: { width: "48.3%", padding: 14, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border },
  typeOn: { backgroundColor: "#F1F6FE", borderColor: ui.primary, borderWidth: 1.5 },
  typeTitle: { fontSize: 18, fontWeight: "800", color: ui.text },
  typeSub: { fontSize: 13, color: ui.muted, marginTop: 8 },
  status: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14 }
});
