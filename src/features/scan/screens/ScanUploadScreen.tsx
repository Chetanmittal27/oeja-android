import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Card, Chip, SectionTitle } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { demoUploadFiles, reasons } from "@/features/scan/services/scanService";
import { validateScanSelection } from "@/features/scan/validation/scanValidation";
import { useScanStore } from "@/features/scan/store/scanStore";
import { ui } from "@/theme/ui";

export function ScanUploadScreen() {
  const navigation = useNavigation<any>();
  const { scanType, reason, set } = useScanStore();
  const [files, setFiles] = useState([...demoUploadFiles]);
  const label = scanType === "X-ray" ? "Chest X-ray" : scanType;

  function next() {
    const err = validateScanSelection(files.length, true);
    if (err) return Alert.alert("Add your scan", err);
    navigation.navigate("ScanConsent");
  }

  return (
    <Screen
      header={<TopBar title="Upload scan" subtitle={`Step 1 of 3 · ${label} for Ramesh`} />}
      footer={<PrimaryButton title="Next: consent" onPress={next} />}
    >
      <View style={styles.track}><View style={[styles.fill, { width: "33.3%" }]} /></View>

      <Pressable
        style={styles.drop}
        onPress={() => Alert.alert("Demo", "File picker is not connected in demo mode. Add expo-document-picker to enable it.")}
        accessibilityRole="button"
        accessibilityLabel="Tap to add files"
      >
        <View style={styles.dropIcon}><MaterialCommunityIcons name="tray-arrow-up" size={30} color={ui.primary} /></View>
        <Text style={styles.dropTitle}>Tap to add files</Text>
        <Text style={styles.dropSub}>DICOM (.dcm), ZIP, or report PDF · up to 2 GB</Text>
      </Pressable>

      <SectionTitle>Files</SectionTitle>
      <Card>
        {files.map((f, i) => (
          <View key={f.id} style={[styles.file, i > 0 && styles.divider]}>
            <View style={styles.fileTop}>
              <View style={[styles.fileIcon, { backgroundColor: f.kind === "pdf" ? "#FFF1D6" : "#E6EEFC" }]}>
                <MaterialCommunityIcons name={f.kind === "pdf" ? "file-document-outline" : "line-scan"} size={24} color={f.kind === "pdf" ? "#C98A0B" : ui.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.fileName}>{f.name}</Text>
                <Text style={styles.fileSub}>{f.size} · uploaded</Text>
              </View>
              {f.state === "uploaded" ? (
                <MaterialCommunityIcons name="check" size={24} color={ui.green} />
              ) : (
                <Pressable onPress={() => setFiles((x) => x.filter((y) => y.id !== f.id))} accessibilityRole="button" accessibilityLabel="Cancel upload">
                  <MaterialCommunityIcons name="close" size={24} color={ui.muted} />
                </Pressable>
              )}
            </View>
            {f.state === "uploading" && (
              <View style={styles.bar}><View style={styles.barFill} /></View>
            )}
          </View>
        ))}
      </Card>

      <SectionTitle>Why do you want a second opinion?</SectionTitle>
      <View style={styles.reasons}>
        {reasons.map((r) => <Chip key={r} label={r} selected={reason === r} onPress={() => set({ reason: r })} />)}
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
  file: { padding: 14 },
  divider: { borderTopWidth: 1, borderTopColor: "#EEF1F7" },
  fileTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  fileIcon: { width: 42, height: 42, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  fileName: { fontSize: 16, fontWeight: "700", color: ui.text },
  fileSub: { fontSize: 12.5, color: ui.muted, marginTop: 1 },
  bar: { height: 6, borderRadius: 3, backgroundColor: "#E3E9F5", marginTop: 10, marginLeft: 54 },
  barFill: { height: 6, borderRadius: 3, width: "100%", backgroundColor: ui.primary },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 }
});
