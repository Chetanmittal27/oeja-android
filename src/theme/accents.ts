export type AccentName = "green" | "blue" | "indigo" | "teal" | "rose" | "amber";

export interface Accent {
  fg: string;
  bg: string;
  grad: [string, string];
}

// Blue theme: every accent is a shade of blue, except rose, which is kept for emergencies.
export const accents: Record<AccentName, Accent> = {
  green: { fg: "#2C5FA8", bg: "#E3EDFC", grad: ["#CFE0FB", "#F1F6FE"] },
  blue: { fg: "#3B74D1", bg: "#E6EFFF", grad: ["#D3E3FF", "#F2F7FF"] },
  indigo: { fg: "#4B55D6", bg: "#E9EBFF", grad: ["#DADEFF", "#F3F4FF"] },
  teal: { fg: "#1B7FB8", bg: "#DFF1FB", grad: ["#CBE9F8", "#F0F9FD"] },
  rose: { fg: "#D63B3B", bg: "#FDECEC", grad: ["#FBD8D8", "#FFF4F4"] },
  amber: { fg: "#0F2257", bg: "#E1E6F4", grad: ["#D5DCEF", "#F3F5FB"] }
};

export const shadow = {
  shadowColor: "#0F2257",
  shadowOpacity: 0.08,
  shadowRadius: 14,
  shadowOffset: { width: 0, height: 6 },
  elevation: 3
} as const;
