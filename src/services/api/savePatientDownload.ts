import { Platform } from "react-native";
import { Directory } from "expo-file-system";
import { api } from "@/services/api/apiClient";

/** Download a signed-in patient's file into the folder they choose. */
export function savePatientDownload(
  path: string, name: string, type: "application/pdf" | "application/zip", params?: { patientId: string },
): Promise<boolean> {
  return savePatientFile(name, type, async () => new Uint8Array(await api.get<ArrayBuffer>(
    path, { responseType: "arraybuffer", params, timeout: 120_000 }
  )));
}

export async function savePatientFile(
  name: string, type: "application/pdf" | "application/zip", load: () => Promise<Uint8Array<ArrayBuffer>>,
): Promise<boolean> {
  let folder: Awaited<ReturnType<typeof Directory.pickDirectoryAsync>> | null = null;
  if (Platform.OS !== "web") {
    try {
      folder = await Directory.pickDirectoryAsync();
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "ERR_PICKER_CANCELLED") return false;
      throw error;
    }
  }
  const bytes = await load();
  const valid = type === "application/pdf"
    ? bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d
    : bytes[0] === 0x50 && bytes[1] === 0x4b;
  if (!valid) throw new Error("Unexpected file");

  if (folder) {
    const file = folder.createFile(name, type);
    try { file.write(bytes); }
    catch (error) {
      try { file.delete(); } catch { /* preserve the original write error */ }
      throw error;
    }
  } else {
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    try {
      const link = document.createElement("a");
      link.href = url;
      link.download = name;
      link.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
  return true;
}
