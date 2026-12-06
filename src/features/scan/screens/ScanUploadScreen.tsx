import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Card, Chip, SectionTitle } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { useScanBootstrap } from "@/features/scan/hooks/scanHooks";
import { useScanStore } from "@/features/scan/store/scanStore";
import { formatBytes, isReportPdf, validateScanFile, validateScanSelection } from "@/features/scan/validation/scanValidation";
import { ui } from "@/theme/ui";

/** Quick-pick reasons; the chosen text is sent as the case reason. */
const REASONS = ["Doctor unsure", "Before surgery", "Peace of mind", "Symptoms not improving"];

export function ScanUploadScreen() {
  const navigation = useNavigation<any>();
  const { scanType, reason, files, familyAccessId, set } = useScanStore();
  const boot = useScanBootstrap();
  const [busy, setBusy] = useState(false);
  const members = boot.data?.members ?? [];
  const forName = familyAccessId ? members.find((m) => m.accessId === familyAccessId)?.name ?? "family member" : "you";

  async function pick() {
    if (busy) return;
    setBusy(true);
    try {
      // Open for every type and check afterwards: MIME filters hide .dcm files on many Android file managers.
      const res = await DocumentPicker.getDocumentAsync({ type: "*/*", multiple: true, copyToCacheDirectory: true });
      if (res.canceled) return;
      let next = [...files];
      const errors: string[] = [];
      for (const a of res.assets ?? []) {
        const name = a.name || "scan-file";
        const err = validateScanFile({ name, size: a.size }, next.length);
        if (err) { errors.push(err); continue; }
        if (next.some((f) => f.uri === a.uri)) continue;
        next = [...next, { uri: a.uri, name, size: a.size ?? 0, mimeType: a.mimeType || "application/octet-stream" }];
      }
      set({ files: next });
      if (errors.length) Alert.alert("Some files were not added", errors.slice(0, 3).join("\n"));
    } catch {
      Alert.alert("Could not open files", "Something went wrong while picking files. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function next() {
    const err = validateScanSelection(files.length, true);
    if (err) return Alert.alert("Add your scan", err);
    navigation.navigate("ScanConsent");
  }

  return (
    <Screen
      header={<TopBar title="Upload scan" subtitle={`Step 1 of 2 · ${scanType} for ${forName}`} />}
      footer={<PrimaryButton title="Next: consent" onPress={next} />}
    >
      <View style={styles.track}><View style={[styles.fill, { width: "50%" }]} /></View>

      {members.length > 0 && (
        <>
          <SectionTitle>Who is this scan for?</SectionTitle>
          <View style={styles.reasons}>
            <Chip label="Myself" selected={!familyAccessId} onPress={() => set({ familyAccessId: null })} />
            {members.map((m) => <Chip key={m.accessId} label={m.name} selected={familyAccessId === m.accessId} onPress={() => set({ familyAccessId: m.accessId })} />)}
          </View>
        </>
      )}

      <Pressable style={styles.drop} onPress={pick} accessibilityRole="button" accessibilityLabel="Tap to add files">
        <View style={styles.dropIcon}><MaterialCommunityIcons name="tray-arrow-up" size={30} color={ui.primary} /></View>
        <Text style={styles.dropTitle}>Tap to add files</Text>
        <Text style={styles.dropSub}>DICOM (.dcm), ZIP, or report PDF · up to 100 MB each</Text>
      </Pressable>

      <SectionTitle>Files</SectionTitle>
      <Card>
        <DataState empty={!files.length} emptyMessage="No files added yet.">
          {files.map((f, i) => (
            <View key={f.uri} style={[styles.file, i > 0 && styles.divider]}>
              <View style={[styles.fileIcon, { backgroundColor: isReportPdf(f) ? "#FFF1D6" : "#E6EEFC" }]}>
                <MaterialCommunityIcons name={isReportPdf(f) ? "file-document-outline" : "line-scan"} size={24} color={isReportPdf(f) ? "#C98A0B" : ui.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fileName} numberOfLines={1}>{f.name}</Text>
                <Text style={styles.fileSub}>{[formatBytes(f.size), "ready to upload"].filter(Boolean).join(" · ")}</Text>
              </View>
              <Pressable onPress={() => set({ files: files.filter((y) => y.uri !== f.uri) })} accessibilityRole="button" accessibilityLabel={`Remove ${f.name}`}>
                <MaterialCommunityIcons name="close" size={24} color={ui.muted} />
              </Pressable>
            </View>
          ))}
        </DataState>
      </Card>

      <SectionTitle>Why do you want a second opinion? (optional)</SectionTitle>
      <View style={styles.reasons}>
        {REASONS.map((r) => <Chip key={r} label={r} selected={reason === r} onPress={() => set({ reason: reason === r ? "" : r })} />)}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  track: { height: 7, borderRadius: 4, backgroundColor: "#E3E9F5", overflow: "hidden" },
  fill: { height: 7, borderRadius: 4, backgroundColor: ui.primary },
  drop: { marginTop: 16, height: 150, borderRadius: 20, borderWidth: 1.5, borderStyle: "dashed", borderColor: ui.dash, backgroundColor: "#F7F9FD", alignItems: "center", justifyContent: "center", gap: 4 },
  dropIcon: { width: 58, height: 58, borderRadius: 18, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center", marginBottom: 6 },
  dropTitle: { fontSize: 17, fontWeight: "800", color: ui.text },
  dropSub: { fontSize: 13, color: ui.muted },
  file: { padding: 14, flexDirection: "row", alignItems: "center", gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: "#EEF1F7" },
  fileIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  fileName: { fontSize: 16, fontWeight: "700", color: ui.text },
  fileSub: { fontSize: 12.5, color: ui.muted, marginTop: 1 },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 }
});
