import { Platform } from "react-native";

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
};
// eslint-disable-next-line no-control-regex
const safeFileName = (name: string) => name.replace(/[&\u0000-\u001f\u007f]/g, "_").slice(-120) || "document";

/** Browsers require a Blob. React Native FormData accepts the native file URI. */
export async function appendDocument(data: FormData, partName: string, doc: { uri: string; name: string; mimeType?: string }) {
  const type = MIME_BY_EXTENSION[doc.name.split(".").pop()?.toLowerCase() ?? ""]
    ?? doc.mimeType ?? "application/octet-stream";
  const name = safeFileName(doc.name);
  if (Platform.OS === "web") {
    const blob = await (await fetch(doc.uri)).blob();
    data.append(partName, new Blob([blob], { type }), name);
    return;
  }
  data.append(partName, { uri: doc.uri, name, type } as unknown as Blob);
}
