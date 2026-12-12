import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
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
      <View style={[styles.box, styles.errorBox]}>
        <MaterialCommunityIcons name="alert-circle-outline" color={colors.dangerDark} size={22} />
        <Text style={styles.errorText} accessibilityRole="alert" accessibilityLiveRegion="polite">We could not load this.</Text>
        {onRetry && (
          <Pressable onPress={onRetry} style={styles.retry} accessibilityRole="button">
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        )}
      </View>
    );
  }
  if (empty) return <View style={styles.box}><Text style={styles.text}>{emptyMessage}</Text></View>;
  return <>{children}</>;
}

const styles = StyleSheet.create({
  box: { padding: 28, alignItems: "center", justifyContent: "center" },
  text: { fontSize: 14, color: ui.muted, textAlign: "center", lineHeight: 20 },
  errorBox: { padding: 16, gap: 8, borderRadius: 12, backgroundColor: colors.dangerLight },
  errorText: { color: colors.dangerDark, fontSize: 14, textAlign: "center" },
  retry: { backgroundColor: colors.surface, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 16 },
  retryText: { color: colors.primaryDark, fontSize: 14, fontWeight: "700" }
});
