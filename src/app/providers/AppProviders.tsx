import React from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ErrorBoundary } from "@/components/feedback/ErrorBoundary";
import { ResponsiveFrame } from "@/components/layout/ResponsiveFrame";
import { QueryProvider } from "./QueryProvider";
import { ThemeProvider } from "./ThemeProvider";

export function AppProviders({ children }: React.PropsWithChildren) {
  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryProvider>
          <ThemeProvider><ResponsiveFrame>{children}</ResponsiveFrame></ThemeProvider>
        </QueryProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
