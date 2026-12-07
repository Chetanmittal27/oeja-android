import { scanAlert } from "../services/scanFeedback";
import { useState } from "react";
import { Platform, StyleSheet, Switch, Text, TextInput, View, type TextInputProps } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Directory } from "expo-file-system";
import { useNavigation, usePreventRemove } from "@react-navigation/native";
import { Card, Chip, ListRow, SectionTitle } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState, PrimaryButton as Button } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { useScanBootstrap } from "@/features/scan/hooks/scanHooks";
import { useScanStore } from "@/features/scan/store/scanStore";
import type { ScanChannel, ScanFileRole } from "@/features/scan/types/scanTypes";
import { formatBytes, MAX_SCAN_FILES, validateScanFile } from "@/features/scan/validation/scanValidation";
import { colors } from "@/theme/colors";

const FORMAT_HINT: Record<ScanChannel, string> = {
  phone_file: "Accepted formats: DICOM (.dcm) or ZIP (.zip) · up to 1 GB per file",
  cd_web_folder: "Accepted formats: DICOM (.dcm) or ZIP (.zip) inside the CD folder · up to 1 GB per file",
  centre_link: "Paste the archive or viewer link from your diagnostic centre.",
  film_photo: "Accepted formats: JPG, JPEG or PNG · up to 1 GB per file",
};

const channels: { code: ScanChannel; label: string }[] = [
  { code: "phone_file", label: "Phone files" }, { code: "cd_web_folder", label: "CD files" },
  { code: "centre_link", label: "Diagnostic centre link" }, { code: "film_photo", label: "X-ray film photo" },
];

function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <TextInput {...props} accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.placeholder} style={styles.input} />;
}

export function ScanUploadScreen() {
  const navigation = useNavigation<any>();
  const s = useScanStore();
  const { scanType, reason, files, familyAccessId, dependent, channel, set } = s;
  const boot = useScanBootstrap();
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(s.requestId ? 3 : 0);
  const bootstrapped = boot.data;
  const locked = !!s.requestId;
  const members = boot.data?.members ?? [];
  usePreventRemove(step > 0 && !locked, () => setStep((current) => Math.max(0, current - 1)));
  const primaryRole = channel === "film_photo" ? "film_photo" : "scan_dicom";

  async function pick(role: ScanFileRole) {
    if (busy) return;
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: "*/*", multiple: role !== "centre_report", copyToCacheDirectory: true });
      if (result.canceled) return;
      let next = [...files];
      const errors: string[] = [];
      for (const asset of result.assets) {
        const name = asset.name || "scan-file";
        const error = validateScanFile({ name, size: asset.size }, next.length, role);
        if (error) {
          errors.push(error);
          continue;
        }
        if (next.some((file) => file.uri === asset.uri)) continue;
        if (role === "centre_report") next = next.filter((file) => file.role !== role);
        next = [...next, { uri: asset.uri, name, size: asset.size ?? 0, mimeType: asset.mimeType || "application/octet-stream", role, file: asset.file }];
      }
      set({ files: next });
      if (errors.length) scanAlert("Some files were not added", errors.slice(0, 3).join("\n"));
    } catch {
      scanAlert("Could not open files", "Try selecting the files again.");
    } finally {
      setBusy(false);
    }
  }

  async function pickFolder() {
    if (busy) return;
    setBusy(true);
    try {
      const folder = await Directory.pickDirectoryAsync();
      const pending = [new Directory(folder.uri)];
      const next = [...files];
      let added = 0;
      while (pending.length && next.length < MAX_SCAN_FILES) {
        const directory = pending.pop()!;
        for (const item of directory.list()) {
          if (item instanceof Directory) {
            pending.push(item);
          } else if (!validateScanFile(item, next.length, "scan_dicom") && !next.some((file) => file.uri === item.uri)) {
            next.push({ uri: item.uri, name: item.name, size: item.size, mimeType: item.type || "application/octet-stream", role: "scan_dicom" });
            added++;
          }
        }
      }
      if (added) set({ files: next });
      else scanAlert("No files added", "Choose a folder with DICOM or ZIP files that fit the upload limits.");
      if (next.length >= MAX_SCAN_FILES) scanAlert("File limit reached", `This case can contain up to ${MAX_SCAN_FILES} files.`);
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "ERR_PICKER_CANCELLED") return;
      scanAlert("Could not open folder", "Choose the scan files individually.");
    } finally {
      setBusy(false);
    }
  }

  function next() {
    if (!bootstrapped) return;
    if (step === 0) {
      if (familyAccessId && !members.some((member) => member.accessId === familyAccessId)) {
        return scanAlert("Patient access", "Choose a patient who has granted booking permission.");
      }
      if (dependent && (!dependent.patientName.trim() || !/^\d{1,3}$/.test(dependent.patientAge) ||
          Number(dependent.patientAge) > 120 || !s.guardianConfirmed)) {
        return scanAlert("Patient details", "Enter the dependent’s name and age, and confirm your authority to act for them.");
      }
    }
    if (step === 1 && (!reason.trim() || !s.question.trim() || bootstrapped.requiredHistory && !s.medicalHistory.trim())) {
      return scanAlert("Complete the intake", "Enter the reason, relevant history (or None), and your question for the radiologist.");
    }
    if (step === 2 && !bootstrapped.modalities[scanType]) return scanAlert("Scan type unavailable", "Choose a listed scan type.");
    if (step < 3) { setStep(step + 1); return; }
    if (channel === "centre_link") {
      try {
        const url = new URL(s.centreLink.trim());
        if (!["https:", "http:"].includes(url.protocol) || !url.hostname || url.username || url.password) throw new Error();
      } catch { return scanAlert("Diagnostic centre link", "Enter a valid HTTP or HTTPS link without embedded credentials."); }
    }
    if (channel !== "centre_link" && !files.some((file) => file.role === primaryRole)) return scanAlert("Add your scan", "Choose at least one scan file to submit.");
    if (channel === "film_photo" && (!s.filmPhotoWarningAccepted || scanType !== "X-ray" || !bootstrapped.allowFilmPhoto)) {
      return scanAlert("Film photo quality", "Film photos require an available X-ray tier and acknowledgment of the quality warning.");
    }
    navigation.navigate("ScanConsent");
  }

  const stepNames = ["Select patient", "Clinical details", "Scan and turnaround", "Upload medical files"];

  return (
    <Screen header={<TopBar title="OejaScan intake" onBack={step > 0 && !locked ? () => setStep(step - 1) : undefined} />} footer={<PrimaryButton
      title={step === 3 ? "Review and consent" : "Continue"} onPress={next} disabled={busy || !bootstrapped} />}>
      <CareFlowBanner title={stepNames[step]} subtitle={`Step ${step + 1} of ${stepNames.length}`} icon="clipboard-text-outline" />
      <DataState loading={boot.isLoading} error={boot.isError} onRetry={() => boot.refetch()} />
      {locked && <Text style={styles.warningText}>Case preparation has started. You can adjust files here and continue the same case.</Text>}
      {step === 0 && <>
      <SectionTitle>Who is this scan for?</SectionTitle>
      <View style={styles.row}>
        <Chip label="Myself" selected={!familyAccessId && !dependent} onPress={() => set({ familyAccessId: null, dependent: null, guardianConfirmed: false })} />
        {members.map((member) => <Chip key={member.accessId} label={member.name} selected={familyAccessId === member.accessId} onPress={() => set({ familyAccessId: member.accessId, dependent: null, guardianConfirmed: false })} />)}
        <Chip label="Dependent or minor" selected={!!dependent} onPress={() => set({ familyAccessId: null, dependent: { patientName: "", patientAge: "", patientGender: "" }, guardianConfirmed: false })} />
      </View>
      {dependent && <View style={styles.fields}>
        <Field label="Patient name as printed on the scan" value={dependent.patientName} onChangeText={(patientName) => set({ dependent: { ...dependent, patientName } })} />
        <Field label="Age in years" value={dependent.patientAge} onChangeText={(patientAge) => set({ dependent: { ...dependent, patientAge: patientAge.replace(/\D/g, "") } })} keyboardType="number-pad" maxLength={3} />
        <View style={styles.warning}>
          <Text style={styles.warningText}>I am authorized to act for this dependent and give consent for the review.</Text>
          <Switch accessibilityLabel="Confirm authority to act for the dependent" value={s.guardianConfirmed}
            onValueChange={(guardianConfirmed) => set({ guardianConfirmed })} />
        </View>
        <View style={styles.row}>{(["Male", "Female", "Other"] as const).map((patientGender) => <Chip key={patientGender} label={patientGender} selected={dependent.patientGender === patientGender} onPress={() => set({ dependent: { ...dependent, patientGender } })} />)}</View>
      </View>}
      </>}
      {step === 1 && <>
      <Field label="Symptoms or reason for review" value={reason} onChangeText={(value) => set({ reason: value })} multiline />
      <Field label={bootstrapped?.requiredHistory ? "Relevant medical history (enter None if applicable)" : "Relevant medical history (optional)"} value={s.medicalHistory} onChangeText={(medicalHistory) => set({ medicalHistory })} multiline />
      <Field label="Question for the radiologist" value={s.question} onChangeText={(question) => set({ question })} multiline />
      </>}
      {step === 2 && <>
      <SectionTitle>Scan type</SectionTitle>
      <View style={styles.row}>
        {(Object.keys(bootstrapped?.modalities ?? {}) as typeof scanType[]).map((type) => (
          <Chip key={type} label={`${type} · ₹${bootstrapped?.prices[type]}`} selected={scanType === type} onPress={() => {
            if (type !== scanType) set({ scanType: type, filmPhotoWarningAccepted: false,
              channel: channel === "film_photo" ? "phone_file" : channel,
              files: files.filter((file) => file.role !== "scan_dicom" && file.role !== "film_photo") });
          }} />
        ))}
      </View>
      <SectionTitle>Turnaround</SectionTitle>
      <View style={styles.row}>
        <Chip label={bootstrapped?.normalHours ? `Normal · ${bootstrapped.normalHours} hr` : "Normal"} selected={s.turnaroundTier === "normal_24h"} onPress={() => set({ turnaroundTier: "normal_24h" })} />
        {bootstrapped?.urgentMinutes && <Chip label={`Urgent · ${bootstrapped.urgentMinutes} min · +₹${bootstrapped.urgentSurcharge}`}
          selected={s.turnaroundTier === "urgent_1h"} onPress={() => set({ turnaroundTier: "urgent_1h" })} />}
      </View>
      </>}
      {step === 3 && <>
      <SectionTitle>Scan source</SectionTitle>
      <View style={styles.row}>{channels.filter((item) => item.code !== "film_photo" || scanType === "X-ray" && bootstrapped?.allowFilmPhoto).map(({ code, label }) => (
        <Chip key={code} label={label} selected={channel === code} disabled={locked} onPress={() => {
          if (!locked && channel !== code) set({ channel: code, filmPhotoWarningAccepted: false, files: files.filter((file) => file.role !== "film_photo" && file.role !== "scan_dicom") });
        }} />
      ))}</View>
      <View style={styles.fields}>
        {channel === "centre_link" ? (
          <>
            <Field label="Diagnostic centre link" value={s.centreLink} onChangeText={(centreLink) => set({ centreLink })} autoCapitalize="none" />
            <Field label="Centre name (optional)" value={s.centreName} onChangeText={(centreName) => set({ centreName })} />
          </>
        ) : <Text style={styles.hint}>{FORMAT_HINT[channel]} · up to {MAX_SCAN_FILES} files</Text>}
        {channel !== "centre_link" && <Button label={channel === "film_photo" ? "Add JPEG or PNG film photo" : "Add DICOM or ZIP files"} onPress={() => pick(primaryRole)} />}
        {channel === "cd_web_folder" && Platform.OS !== "web" && <Button label="Choose CD folder" variant="outline" onPress={pickFolder} />}
        {channel === "film_photo" && <View style={styles.warning}>
          <Text style={styles.warningText}>A film photo may reduce image quality and limit the review.</Text>
          <Switch accessibilityLabel="Acknowledge film photo quality warning" value={s.filmPhotoWarningAccepted} onValueChange={(filmPhotoWarningAccepted) => set({ filmPhotoWarningAccepted })} />
        </View>}
        <Button label="Add original centre report" variant="outline" onPress={() => pick("centre_report")} />
        <Text style={styles.hint}>Report: PDF, JPG or PNG · up to 1 GB</Text>
        <Button label="Add supporting documents" variant="outline" onPress={() => pick("patient_document")} />
        <Text style={styles.hint}>Documents: PDF, JPG or PNG · up to 1 GB each</Text>
      </View>
      {files.length > 0 && <>
        <SectionTitle>Selected files</SectionTitle>
        <Card>{files.map((item, index) => (
          <ListRow key={item.uri} first={index === 0} icon="file-document-outline" tone="blue" title={item.name}
            sub={[item.role.replace(/_/g, " "), formatBytes(item.size), s.uploaded.includes(item.uri) ? "Uploaded" : "Tap to remove"].filter(Boolean).join(" · ")}
            onPress={s.uploaded.includes(item.uri) ? undefined : () => set({ files: files.filter((file) => file.uri !== item.uri) })} />
        ))}</Card>
      </>}
      </>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  fields: { gap: 10, marginTop: 12 },
  warning: { flexDirection: "row", alignItems: "center", gap: 10 },
  hint: { color: colors.textMuted, fontSize: 13, lineHeight: 19 },
  warningText: { color: colors.textMuted, flex: 1 },
  input: { padding: 12, color: colors.text, backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, marginVertical: 4 },
});
