import React from "react";
import { Platform } from "react-native";
import { usePreventScreenCapture } from "expo-screen-capture";

// Chosen once at load time so the hook order never changes between renders.
const useScreenCaptureBlock: () => void = Platform.OS === "web" ? () => undefined : () => usePreventScreenCapture();

/**
 * Wraps a screen that shows medical information so it cannot be screenshotted or screen-recorded
 * while it is open (Android blocks both and hides it in the recent-apps view; iOS blocks recording and
 * capture where the OS allows it). Applied centrally in app/navigation/routes.ts.
 */
export function withScreenProtection<P extends object>(Component: React.ComponentType<P>): React.ComponentType<P> {
  function Protected(props: P) {
    useScreenCaptureBlock();
    return <Component {...props} />;
  }
  Protected.displayName = `Protected(${Component.displayName ?? Component.name ?? "Screen"})`;
  return Protected;
}
