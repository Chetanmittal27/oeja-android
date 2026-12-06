import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { Card, Chevron, ListRow, Pill, SectionTitle } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { useScanBootstrap, useScanCases } from "@/features/scan/hooks/scanHooks";
import { useScanStore } from "@/features/scan/store/scanStore";
import type { ScanType } from "@/features/scan/types/scanTypes";
import { ui } from "@/theme/ui";

const TYPES: ScanType[] = ["X-ray", "CT scan", "MRI"];

export function ScanHomeScreen() {
  const navigation = useNavigation<any>();
  const { scanType, set } = useScanStore();
  const boot = useScanBootstrap();
  const cases = useScanCases();
  const list = cases.data ?? [];
  const hours = boot.data?.normalHours;

  return (
    <Screen header={<TopBar title="OejaScan" subtitle="Second opinion from a senior radiologist" />}>
      <LinearGradient colors={["#112463", "#2A5CAA"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <Text style={styles.heroTitle}>{hours ? `Report in ${hours} hours,` : "Get a second opinion,"}{"\n"}signed by an MD radiologist</Text>
        <Text style={styles.heroTags}>✓ AI-assisted   ✓ Radiologist signed   ✓ Private</Text>
      </LinearGradient>

      <SectionTitle>Choose scan type</SectionTitle>
      <DataState loading={boot.isLoading} error={boot.isError} onRetry={() => boot.refetch()} empty={!!boot.data && !Object.keys(boot.data.prices).length} emptyMessage="No scan types are available right now.">
        <View style={styles.types}>
          {TYPES.filter((t) => boot.data?.prices[t] !== undefined).map((t) => {
            const on = scanType === t;
            return (
              <Pressable key={t} onPress={() => set({ scanType: t })} style={[styles.type, on && styles.typeOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={styles.typeTitle}>{t}</Text>
                <Text style={styles.typeSub}>from ₹{boot.data?.prices[t]}</Text>
              </Pressable>
            );
          })}
        </View>
      </DataState>

      <SectionTitle>How do you have the scan?</SectionTitle>
      <Card>
        <ListRow first icon="tray-arrow-up" tone="blue" title="Upload scan files" sub="DICOM (.dcm), ZIP or report PDF from this phone" onPress={() => navigation.navigate("ScanUpload")} trailing={<Chevron />} />
      </Card>
      <Text style={styles.note}>Have a CD? Upload it from the Oeja website on a computer.</Text>

      <SectionTitle>Your cases</SectionTitle>
      <Card>
        <DataState loading={cases.isLoading} error={cases.isError} onRetry={() => cases.refetch()} empty={!list.length} emptyMessage="No scans yet. Upload a scan to get a second opinion.">
          {list.map((c, i) => {
            const ready = c.stage === "ready";
            const closed = c.stage === "closed";
            return (
              <ListRow
                key={c.id}
                first={i === 0}
                icon={ready ? "check" : closed ? "close" : "clock-outline"}
                tone={ready ? "green" : closed ? "amber" : "blue"}
                title={`${c.title} · ${c.member}`}
                sub={[c.caseNo, c.detail].filter(Boolean).join(" · ")}
                onPress={() => navigation.navigate(ready ? "ScanReport" : "ScanStatus", { caseId: c.id })}
                trailing={<Pill label={c.label} tone={ready ? "green" : closed ? "grey" : "blue"} style={styles.status} />}
              />
            );
          })}
        </DataState>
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
  note: { fontSize: 13, color: ui.muted, marginTop: 10, lineHeight: 19 },
  status: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 14 }
});
