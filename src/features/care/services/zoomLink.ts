import { Linking } from "react-native";

export function zoomLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const host = url.hostname;
    return url.protocol === "https:" && !url.username && !url.password && !url.port &&
      ["zoom.us", "zoom.com"].some((domain) => host === domain || host.endsWith(`.${domain}`))
      ? url.href : null;
  } catch { return null; }
}

export async function openZoom(value: unknown) {
  const url = zoomLink(value);
  if (!url) throw new Error("Zoom link unavailable");
  await Linking.openURL(url);
}
