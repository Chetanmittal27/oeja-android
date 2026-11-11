import React from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Card, Pill } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { FAMILY_DISCOUNT, SCAN_PRICING, useScanStore } from "@/features/scan/store/scanStore";
import { ui } from "@/theme/ui";

export function ScanConsentScreen() {
  const navigation = useNavigation<any>();
  const s = useScanStore();
  const price = SCAN_PRICING[s.scanType];
  const total = price.from - FAMILY_DISCOUNT;

  const rows = [
    { title: "Radiologist review", badge: "Required", tone: "red" as const, sub: "A licensed radiologist reads your scan with AI help and signs the report.", value: true, locked: true },
    { title: "Keep my copy in Vault", sub: "Free for 30 days. Keep longer with a Vault plan.", value: s.vaultCopy, onChange: (v: boolean) => s.set({ vaultCopy: v }) },
    { title: "Send report to my ABHA", sub: "So any hospital can see it when you allow.", value: s.sendToAbha, onChange: (v: boolean) => s.set({ sendToAbha: v }) },
    { title: "Help improve Oeja AI", badge: "Optional", tone: "grey" as const, sub: "De-identified scan used for research. Say no anytime — it won't change your report or price.", value: s.improveAi, onChange: (v: boolean) => s.set({ improveAi: v }) }
  ];

  function pay() {
    // Demo only. A real build must record versioned consent server-side before taking payment.
    Alert.alert("Demo payment", "No money was charged. Your scan case was created.", [{ text: "View status", onPress: () => navigation.navigate("ScanStatus") }]);
  }

  return (
    <Screen
      header={<TopBar title="Your consent" subtitle="Step 2 of 3 · read in Hindi ▸" />}
      footer={<PrimaryButton title={`I agree · Pay ₹${total}`} onPress={pay} />}
    >
      <View style={styles.track}><View style={[styles.fill, { width: "66.6%" }]} /></View>

      <Card style={{ marginTop: 16 }}>
        {rows.map((r, i) => (
          <View key={r.title} style={[styles.row, i > 0 && styles.divider]}>
            <View style={{ flex: 1 }}>
              <View style={styles.titleRow}>
                <Text style={styles.title}>{r.title}</Text>
                {r.badge ? <Pill label={r.badge} tone={r.tone} /> : null}
              </View>
              <Text style={styles.sub}>{r.sub}</Text>
            </View>
            <Switch
              value={r.value}
              disabled={r.locked}
              onValueChange={r.onChange}
              trackColor={{ false: "#D9DEE8", true: r.locked ? "#7FBF9C" : ui.green }}
              thumbColor="#fff"
              accessibilityLabel={r.title}
            />
          </View>
        ))}
      </Card>

      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 4 }}>
        <Line label={price.label} value={`₹${price.from}`} />
        <Line label="Family Plan discount" value={`- ₹${FAMILY_DISCOUNT}`} green />
        <Line label="To pay" value={`₹${total}`} bold last />
      </Card>

      <Text style={styles.foot}>Consent recorded with time and version. Withdraw anytime from Profile → Privacy.</Text>
    </Screen>
  );
}

function Line({ label, value, green, bold, last }: { label: string; value: string; green?: boolean; bold?: boolean; last?: boolean }) {
  return (
    <View style={[styles.line, !last && styles.dash]}>
      <Text style={[styles.lineLabel, bold && styles.bold]}>{label}</Text>
      <Text style={[styles.lineValue, green && { color: ui.green }, bold && styles.bold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 7, borderRadius: 4, backgroundColor: "#E3E9F5", overflow: "hidden" },
  fill: { height: 7, borderRadius: 4, backgroundColor: ui.primary },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  divider: { borderTopWidth: 1, borderTopColor: "#EEF1F7" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  title: { fontSize: 17, fontWeight: "800", color: ui.text },
  sub: { fontSize: 14, color: ui.muted, marginTop: 4, lineHeight: 20 },
  line: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14 },
  dash: { borderBottomWidth: 1, borderBottomColor: "#E9EDF5", borderStyle: "dashed" },
  lineLabel: { fontSize: 16, color: ui.textSoft },
  lineValue: { fontSize: 16, fontWeight: "700", color: ui.text },
  bold: { fontSize: 17, fontWeight: "800", color: ui.text },
  foot: { fontSize: 14, color: ui.muted, marginTop: 14, lineHeight: 20, paddingHorizontal: 2 }
});
