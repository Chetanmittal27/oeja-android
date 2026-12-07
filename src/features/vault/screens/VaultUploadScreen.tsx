import { useState } from "react";
import { StyleSheet, TextInput, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { Chip } from "@/components/kit/Parts";
import { PageHeader, Screen, SectionLabel } from "@/components/ui";
import { PatientDocumentUpload } from "@/features/care/components/PatientDocumentUpload";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { vaultService } from "@/features/vault/services/vaultService";
import type { VaultRecordType } from "@/features/vault/types/vaultTypes";
import { colors } from "@/theme/colors";

const types: VaultRecordType[] = ["Report", "Prescription", "Lab", "Discharge", "Bill", "Photo"];

export function VaultUploadScreen() {
  const [type, setType] = useState<VaultRecordType>("Report");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");
  const { uid } = usePatientScope();
  const qc = useQueryClient();

  return (
    <Screen>
      <PageHeader title="Add Vault record" />
      <SectionLabel>Record type</SectionLabel>
      <View style={styles.row}>
        {types.map((item) => <Chip key={item} label={item} selected={type === item} onPress={() => setType(item)} />)}
      </View>
      <TextInput value={title} onChangeText={setTitle} maxLength={200} placeholder="Title" accessibilityLabel="Title" placeholderTextColor={colors.placeholder} style={styles.input} />
      <TextInput value={notes} onChangeText={setNotes} multiline placeholder="Notes (optional)" accessibilityLabel="Notes" placeholderTextColor={colors.placeholder} style={styles.input} />
      <TextInput value={tags} onChangeText={setTags} placeholder="Tags (comma separated)" accessibilityLabel="Tags" placeholderTextColor={colors.placeholder} style={styles.input} />
      <PatientDocumentUpload label="Upload to Vault" description="PDF, JPEG, or PNG up to 15 MiB. An active Vault plan and storage consent are required."
        types={["application/pdf", "image/jpeg", "image/png"]} maxBytes={15 * 1024 * 1024} submit={async (file) => {
          await vaultService.uploadRecord(file, { type, title: title.trim() || file.name.slice(0, 200), notes: notes.trim(), tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean) });
          await Promise.all([
            qc.invalidateQueries({ queryKey: ["patient", uid, "vault"] }),
            qc.invalidateQueries({ queryKey: ["patient", uid, "records"] }),
          ]);
          setTitle("");
          setNotes("");
          setTags("");
        }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 12, color: colors.text, padding: 12, marginBottom: 10 },
});
