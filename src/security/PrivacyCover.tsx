import React, { useEffect, useRef, useState } from "react";
import { AppState, type AppStateStatus, Image, StyleSheet, View } from "react-native";
import { env } from "@/config/env";
import { SECURITY } from "@/config/security";
import { useAuthStore } from "@/features/auth/store/authStore";

const logo = require("@/assets/images/oeja-logo.jpg");

/**
 * Two protections that matter for a health app:
 *  1. Covers the app with the Oeja logo whenever it is not in the foreground, so medical data never
 *     appears in the app-switcher preview.
 *  2. Signs the user out if the app stayed in the background longer than the configured timeout.
 * Mount once, above everything else (see App.tsx).
 */
export function PrivacyCover() {
  const [covered, setCovered] = useState(AppState.currentState !== "active");
  const leftAt = useRef<number | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (next: AppStateStatus) => {
      if (next !== "active") {
        if (leftAt.current === null) leftAt.current = Date.now();
        setCovered(true);
        return;
      }

      const away = leftAt.current === null ? 0 : Date.now() - leftAt.current;
      leftAt.current = null;
      const { isAuthenticated, signOut } = useAuthStore.getState();
      if (isAuthenticated && !env.skipLogin && away > SECURITY.session.backgroundTimeoutMs) signOut();
      setCovered(false);
    });
    return () => subscription.remove();
  }, []);

  if (!covered) return null;

  return (
    <View style={styles.cover} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={logo} style={styles.logo} resizeMode="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { ...StyleSheet.absoluteFillObject, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center", zIndex: 9999, elevation: 9999 },
  logo: { width: 140, height: 132 }
});
