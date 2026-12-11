import { useEffect, useState } from "react";
import { ActivityIndicator, Image, Modal, Platform, StyleSheet, Text, View } from "react-native";
import { File, Paths } from "expo-file-system";
import { PrimaryButton } from "@/components/ui";
import { savePatientFile } from "@/services/api/savePatientDownload";
import { getErrorMessage } from "@/services/api/apiError";
import { ui } from "@/theme/ui";
import { rekhaChatService } from "../services/rekhaChatService";
import type { RekhaChatFilePart } from "../types/rekhaChatTypes";

export interface AttachmentTarget { messageId: string; part: RekhaChatFilePart }
type Attachment = Awaited<ReturnType<typeof rekhaChatService.attachment>>;

export function RekhaChatAttachment({ bookingId, target, close }: { bookingId: string; target: AttachmentTarget; close: () => void }) {
  const [file, setFile] = useState<Attachment>();
  const [uri, setUri] = useState("");
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let local: File | undefined;
    let objectUrl: string | undefined;
    void rekhaChatService.attachment(bookingId, target.messageId, target.part, controller.signal).then((asset) => {
      if (controller.signal.aborted) return;
      if (asset.type !== "application/pdf" && !["image/jpeg", "image/png"].includes(asset.type)) throw new Error("Unsupported file");
      if (Platform.OS === "web") {
        objectUrl = URL.createObjectURL(new Blob([asset.bytes], { type: asset.type }));
        setUri(objectUrl);
      } else if (asset.type.startsWith("image/")) {
        local = new File(Paths.cache, `rekha-preview-${Date.now()}-${target.messageId}.${asset.type === "image/png" ? "png" : "jpg"}`);
        local.write(asset.bytes);
        setUri(local.uri);
      }
      setFile(asset);
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(getErrorMessage(failure));
    });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      try { if (local?.exists) local.delete(); } catch { /* cache cleanup is best effort */ }
    };
  }, [attempt, bookingId, target.messageId, target.part]);

  async function save() {
    if (!file || saving) return;
    setSaving(true);
    try {
      if (Platform.OS === "web") {
        const link = document.createElement("a");
        link.href = uri;
        link.download = file.name;
        link.click();
      } else if (file.type === "application/pdf") {
        await savePatientFile(file.name, "application/pdf", async () => file.bytes);
      } else {
        const folder = await import("expo-file-system").then(({ Directory }) => Directory.pickDirectoryAsync());
        const destination = folder.createFile(file.name, file.type);
        try { destination.write(file.bytes); }
        catch (failure) { destination.delete(); throw failure; }
      }
    } catch (failure) {
      if ((failure as { code?: string })?.code !== "ERR_PICKER_CANCELLED") setError(getErrorMessage(failure));
    } finally { setSaving(false); }
  }

  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View style={styles.panel}>
          <Text style={styles.title}>{file?.name ?? "Attachment"}</Text>
          {!file && !error && <ActivityIndicator color={ui.primary} accessibilityLabel="Loading attachment" />}
          {!!error && <Text style={styles.text} accessibilityRole="alert">{error}</Text>}
          {file?.type.startsWith("image/") && !!uri && <Image source={{ uri }} style={styles.preview} resizeMode="contain" accessibilityRole="image" accessibilityLabel={file.name} />}
          {file?.type === "application/pdf" && Platform.OS === "web" && !!uri && (
            <PrimaryButton label="Preview PDF" variant="outline" onPress={() => window.open(uri, "_blank", "noopener,noreferrer")} />
          )}
          {file && <PrimaryButton label={saving ? "Saving…" : "Save file"} onPress={saving ? undefined : () => void save()} />}
          {!file && !!error && <PrimaryButton label="Retry" onPress={() => { setError(""); setAttempt(attempt + 1); }} />}
          <PrimaryButton label="Close" variant="outline" onPress={close} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: "center", backgroundColor: "rgba(17,26,46,0.65)", padding: 24 },
  panel: { width: "100%", maxWidth: 540, alignSelf: "center", backgroundColor: ui.card, borderRadius: 20, padding: 18, gap: 12 },
  title: { color: ui.text, fontSize: 18, fontWeight: "800" },
  text: { color: ui.textSoft },
  preview: { width: "100%", height: 270 },
});
