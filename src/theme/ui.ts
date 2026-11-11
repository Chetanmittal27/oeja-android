/** Design tokens measured from the Oeja UI screenshots. */
export const ui = {
  bg: "#F3F5FA",
  card: "#FFFFFF",
  text: "#111A2E",
  textSoft: "#4A5670",
  muted: "#7C879B",
  border: "#E6EAF2",
  dash: "#C9D3E6",
  primary: "#2D5FAA",
  primaryTint: "#E8EFFB",
  navy: "#0F1F5C",
  navyGrad: ["#102260", "#2A5CAA"] as [string, string],
  red: "#D93A3A",
  redBg: "#FCE9E9",
  redBorder: "#F5C9C9",
  green: "#1F8A5B",
  greenBg: "#E4F4EB",
  amber: "#B7791F",
  amberBg: "#FFF1D6",
  grey: "#E9EDF5"
};

export type TileTone = "teal" | "blue" | "green" | "amber" | "indigo" | "orange" | "pink" | "purple" | "red";

export const tones: Record<TileTone, { bg: string; fg: string }> = {
  teal: { bg: "#DDF3F0", fg: "#12948E" },
  blue: { bg: "#E6EEFC", fg: "#2D5FAA" },
  green: { bg: "#E3F5EA", fg: "#1F8A5B" },
  amber: { bg: "#FFF1D6", fg: "#C98A0B" },
  indigo: { bg: "#E9E8FB", fg: "#4B4BC8" },
  orange: { bg: "#FDEBDD", fg: "#D2691E" },
  pink: { bg: "#F8E6F1", fg: "#A23B8A" },
  purple: { bg: "#EEE8FA", fg: "#7A4CC2" },
  red: { bg: "#FCE9E9", fg: "#D93A3A" }
};

export const cardShadow = {
  shadowColor: "#1B2B55",
  shadowOpacity: 0.05,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 },
  elevation: 1
} as const;
