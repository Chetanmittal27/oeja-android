import React, { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import * as DocumentPicker from "expo-document-picker";
import { rekhaService } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { REPORT_NOTE_MAX } from "@/features/rekha/validation/rekhaValidation";
import { getErrorMessage } from "@/services/api/apiError";
import { ui } from "@/theme/ui";
import { ActionButton, Heading, Notice, sharedStyles as c } from "./BookingUi";

const MAX_BYTES = 10 * 1024 * 1024; // the backend upload limit
const OK_EXTENSION = /\.(pdf|jpe?g|png)$/i;

function UploadRow({ title, hint, name, url, onDone, onClear }: { title: string; hint: string; name: string; url: string; onDone: (url: string, name: string) => void; onClear: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const choose = async () => {
    if (busy) return;
    setError("");
    try {
      // Open the picker for every file type and check the choice afterwards: filtering inside the picker hides files on some phones.
      const result = await DocumentPicker.getDocumentAsync({ type: "*/*", multiple: false, copyToCacheDirectory: true });
      const asset = !result.canceled ? result.assets?.[0] : undefined;
      if (!asset) return;
      const fileName = asset.name || "document";
      if (!OK_EXTENSION.test(fileName)) return setError("Please choose a PDF, JPG or PNG file.");
      if (!asset.size) return setError("That file is empty. Please choose another.");
      if (asset.size > MAX_BYTES) return setError("That file is larger than 10 MB. Please choose a smaller one.");
      setBusy(true);
      onDone(await rekhaService.uploadDocument({ uri: asset.uri, name: fileName, mimeType: asset.mimeType }), fileName);
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={s.upload}>
      <Text style={s.uploadTitle}>{title}</Text>
      <Text style={s.hint}>{hint}</Text>
      {url ? <Text style={s.done}>Uploaded: {name}</Text> : null}
      <ActionButton title={busy ? "Uploading…" : url ? "Choose a different file" : "Upload file"} icon="upload" tone="outline" disabled={busy} onPress={choose} />
      {url ? <ActionButton title="Remove" tone="outline" onPress={onClear} /> : null}
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
    </View>
  );
}

/** Report collection needs the family's signed authorisation: an uploaded document, a written note, or both. */
export function ReportAuthorization() {
  const f = useBookingStore();
  return (
    <>
      <Heading hint="Rekha can collect reports only with the family's written permission.">Authorisation for report collection</Heading>
      <View style={c.card}>
        <UploadRow title="Signed authorisation" hint="A photo or PDF of the signed letter (up to 10 MB)." name={f.reportAuthName} url={f.reportAuthUrl} onDone={(reportAuthUrl, reportAuthName) => f.set({ reportAuthUrl, reportAuthName })} onClear={() => f.set({ reportAuthUrl: "", reportAuthName: "" })} />
        <UploadRow title="ID of the person authorising (optional)" hint="A photo or PDF of an ID document (up to 10 MB)." name={f.reportIdName} url={f.reportIdUrl} onDone={(reportIdUrl, reportIdName) => f.set({ reportIdUrl, reportIdName })} onClear={() => f.set({ reportIdUrl: "", reportIdName: "" })} />
        <Text style={c.label}>Authorisation note</Text>
        <TextInput value={f.reportNote} onChangeText={(reportNote) => f.set({ reportNote })} placeholder="e.g. I authorise Rekha to collect my father's blood reports from the lab." placeholderTextColor={ui.muted} style={[c.input, { minHeight: 88 }]} multiline maxLength={REPORT_NOTE_MAX} accessibilityLabel="Authorisation note" />
        {!f.reportAuthUrl && !f.reportNote.trim() ? <Notice tone="warn">Upload the signed authorisation or write a note to continue.</Notice> : null}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  upload: { gap: 8 },
  uploadTitle: { fontSize: 16, fontWeight: "800", color: ui.text },
  hint: { fontSize: 14.5, color: ui.textSoft },
  done: { fontSize: 15, fontWeight: "700", color: ui.green },
  error: { fontSize: 14.5, color: ui.red }
});
