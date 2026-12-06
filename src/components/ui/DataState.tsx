import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { ui } from "@/theme/ui";

interface Props {
  loading?: boolean;
  error?: boolean;
  /** True when the request succeeded but returned nothing. */
  empty?: boolean;
  /** Shown when `empty`, e.g. "No records available." */
  emptyMessage?: string;
  onRetry?: () => void;
  children?: React.ReactNode;
}

/**
 * One consistent loading / error / empty view for real-data screens.
 * Renders `children` only when there is data to show.
 */
export function DataState({ loading, error, empty, emptyMessage = "No records available.", onRetry, children }: Props) {
  if (loading) return <View style={styles.box}><ActivityIndicator color={ui.primary} /></View>;
  if (error) {
    return (
      <Pressable onPress={onRetry} style={styles.box} accessibilityRole="button">
        <Text style={styles.text}>We could not load this. Tap to try again.</Text>
      </Pressable>
    );
  }
  if (empty) return <View style={styles.box}><Text style={styles.text}>{emptyMessage}</Text></View>;
  return <>{children}</>;
}

const styles = StyleSheet.create({
  box: { padding: 28, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 14, color: ui.muted, textAlign: "center", lineHeight: 20 }
});
