import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { Card, PrimaryButton } from "@/components/ui";
import { getErrorMessage } from "@/services/api/apiError";
import { showValidationFeedback } from "@/services/alerts/appAlert";
import { colors } from "@/theme/colors";

export function PatientDocumentUpload({ types, label, description, maxBytes, submit }: {
  types: string[];
  label: string;
  description: string;
  maxBytes?: number;
  submit: (file: DocumentPicker.DocumentPickerAsset) => Promise<unknown>;
}) {
  const [file, setFile] = useState<DocumentPicker.DocumentPickerAsset>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ error: boolean; message: string }>();

  const choose = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
      if (result.canceled) return;
      const picked = result.assets[0];
      if (maxBytes && picked.size !== undefined && picked.size > maxBytes) {
        setStatus({ error: true, message: "This file exceeds the upload size limit." });
        return;
      }
      setFile(picked);
      setStatus(undefined);
    } catch {
      setStatus({ error: true, message: "Could not select a file." });
    }
  };

  const upload = async () => {
    if (busy) return;
    if (!file) {
      showValidationFeedback(["Tap Choose file to select a document, then try uploading again."], "Choose a file");
      return;
    }
    setBusy(true);
    setStatus(undefined);
    try {
      await submit(file);
      setFile(undefined);
      setStatus({ error: false, message: "File submitted." });
    } catch (error) {
      setStatus({ error: true, message: getErrorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={styles.card}>
      <Text style={styles.description}>{description}</Text>
      {file && <Text style={styles.name}>{file.name}</Text>}
      <PrimaryButton label={file ? "Change file" : "Choose file"} variant="outline" icon="file-outline" onPress={busy ? undefined : choose} />
      <PrimaryButton label={busy ? "Submitting…" : label} onPress={busy ? undefined : upload} />
      {status && <Text accessibilityRole={status.error ? "alert" : undefined} accessibilityLiveRegion="polite" style={{ color: status.error ? colors.danger : colors.success }}>{status.message}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 10 },
  description: { fontSize: 14, color: colors.textMuted },
  name: { fontSize: 14, fontWeight: "700", color: colors.text },
});
