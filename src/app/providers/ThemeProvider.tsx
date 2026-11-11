import React from "react";
import { colors } from "@/theme/colors";

export const appTheme = { colors };

export function ThemeProvider({ children }: React.PropsWithChildren) {
  // Kept as a wrapper so a full theme context can be added without changing App.tsx.
  return <>{children}</>;
}
