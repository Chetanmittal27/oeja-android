import React, { useState } from "react";
import { Alert, StyleSheet, Switch, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { Card, Pill } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useScanBootstrap } from "@/features/scan/hooks/scanHooks";
import { scanService } from "@/features/scan/services/scanService";
import { useScanStore } from "@/features/scan/store/scanStore";
import { ui } from "@/theme/ui";

export function ScanConsentScreen() {
  const navigation = useNavigation<any>();
  const s = useScanStore();
  const boot = useScanBootstrap();
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  // A case created but not fully uploaded is retried instead of creating a duplicate.
  const [pendingCaseId, setPendingCaseId] = useState<string | null>(null);

  const base = boot.data?.prices[s.scanType];
  const vault = boot.data?.vaultAddOn ?? 0;
  const total = base === undefined ? null : base + (s.paidVault ? vault : 0);

  const rows = [
    { title: "Radiologist review", badge: "Required", tone: "red" as const, sub: "A licensed radiologist reads your scan with AI help and signs the report.", value: true, locked: true },
    { title: "Keep my copy in Vault longer", sub: vault ? `Optional add-on, ₹${vault} a year. Your copy is kept for a limited time without it.` : "Optional add-on. Your copy is kept for a limited time without it.", value: s.paidVault, onChange: (v: boolean) => s.set({ paidVault: v }) },
    { title: "Send report to my ABHA", sub: "So any hospital can see it when you allow.", value: s.sendToAbha, onChange: (v: boolean) => s.set({ sendToAbha: v }) },
    { title: "Help improve Oeja AI", badge: "Optional", tone: "grey" as const, sub: "De-identified scan used for research. Say no anytime — it won't change your report or price.", value: s.improveAi, onChange: (v: boolean) => s.set({ improveAi: v }) }
  ];

  async function submit() {
    if (busy) return;
    if (!enabled) return Alert.alert("Sign in", "Please sign in with a patient account to submit a scan.");
    if (!s.files.length) return Alert.alert("Add your scan", "Add at least one scan file first.");
    setBusy(true);
    let caseId = pendingCaseId;
    let urgentMessage = "";
    try {
      if (!caseId) {
        const created = await scanService.createCase({ reason: s.reason, scanType: s.scanType, familyAccessId: s.familyAccessId, paidVault: s.paidVault, sendToAbha: s.sendToAbha, improveAi: s.improveAi });
        caseId = created.id;
        urgentMessage = created.urgentMessage;
        setPendingCaseId(caseId);
      }
      await scanService.uploadFiles(caseId, s.files);
    } catch {
      setBusy(false);
      Alert.alert(
        caseId ? "Upload did not finish" : "Could not submit",
        caseId ? "Your case was created but the files did not upload. Tap the button again to retry the upload." : "We could not create your scan case. Check your connection and try again."
      );
      return;
    }
    setBusy(false);
    void qc.invalidateQueries({ queryKey: ["patient", uid, "scan"] });
    const done = caseId;
    s.reset();
    setPendingCaseId(null);
    Alert.alert(urgentMessage ? "Urgent symptoms noted" : "Scan submitted", urgentMessage || "Your scan was uploaded. You can follow its progress under Your cases.", [
      { text: "View status", onPress: () => navigation.navigate("ScanStatus", { caseId: done }) }
    ]);
  }

  return (
    <Screen
      header={<TopBar title="Your consent" subtitle="Step 2 of 2" />}
      footer={<PrimaryButton title={busy ? "Submitting…" : pendingCaseId ? "Retry upload" : "I agree · Submit scan"} onPress={submit} />}
    >
      <View style={styles.track}><View style={[styles.fill, { width: "100%" }]} /></View>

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
              disabled={r.locked || busy}
              onValueChange={r.onChange}
              trackColor={{ false: "#D9DEE8", true: r.locked ? "#7FBF9C" : ui.green }}
              thumbColor="#fff"
              accessibilityLabel={r.title}
            />
          </View>
        ))}
      </Card>

      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 4 }}>
        <DataState loading={boot.isLoading} error={boot.isError} onRetry={() => boot.refetch()} empty={total === null} emptyMessage="Pricing is not available for this scan type right now.">
          <Line label={`${s.scanType} review`} value={`₹${base}`} last={!s.paidVault} />
          {s.paidVault ? <Line label="Vault add-on" value={`₹${vault}`} last /> : null}
          <Line label="Quoted fee" value={`₹${total}`} bold last />
        </DataState>
      </Card>

      <Text style={styles.foot}>Payment is not available in the app yet, so nothing is charged now. Urgent symptoms may move your case to the faster queue at an extra fee. Consent is recorded with time and version.</Text>
    </Screen>
  );
}

function Line({ label, value, bold, last }: { label: string; value: string; bold?: boolean; last?: boolean }) {
  return (
    <View style={[styles.line, !last && styles.dash]}>
      <Text style={[styles.lineLabel, bold && styles.bold]}>{label}</Text>
      <Text style={[styles.lineValue, bold && styles.bold]}>{value}</Text>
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
