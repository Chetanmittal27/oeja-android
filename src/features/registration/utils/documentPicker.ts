import * as DocumentPicker from "expo-document-picker";
import type { PickedDocument } from "@/features/registration/types";

export const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const OK_MIME = ["application/pdf", "image/jpeg", "image/jpg", "image/png"];
const OK_EXTENSION = /\.(pdf|jpe?g|png)$/i;

export type PickResult =
  | { status: "picked"; file: PickedDocument }
  | { status: "cancelled" }
  | { status: "error"; message: string };

/**
 * Opens the file picker for a registration document (PDF, JPG or PNG up to 5 MB).
 *
 * The picker is opened for every file type and the choice is checked afterwards. Filtering by MIME type inside the
 * picker hides files on many Samsung / Xiaomi / Poco file managers and on some browsers (a file with no registered
 * type simply never appears), which made uploads look broken.
 */
export async function pickRegistrationDocument(): Promise<PickResult> {
  try {
    const result = await DocumentPicker.getDocumentAsync({ type: "*/*", multiple: false, copyToCacheDirectory: true });
    const asset = !result.canceled ? result.assets?.[0] : undefined;
    if (!asset) return { status: "cancelled" };

    const name = asset.name || "document";
    const mime = (asset.mimeType ?? "").toLowerCase();
    if (!OK_EXTENSION.test(name) && !OK_MIME.includes(mime)) {
      return { status: "error", message: `"${name}" is not a supported file. Upload a PDF, JPG or PNG.` };
    }
    if (asset.size === 0) return { status: "error", message: `"${name}" is empty. Please choose a different file.` };
    if (asset.size && asset.size > MAX_DOCUMENT_BYTES) return { status: "error", message: `"${name}" is larger than 5MB. Please choose a smaller file.` };
    return { status: "picked", file: { uri: asset.uri, name, mimeType: mime || undefined } };
  } catch {
    return { status: "error", message: "Something went wrong while picking the file. Please try again." };
  }
}
