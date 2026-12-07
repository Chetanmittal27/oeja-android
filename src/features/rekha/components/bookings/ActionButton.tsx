import React from "react";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;
type Tone = "primary" | "outline" | "danger" | "dangerSolid" | "soft";

const palette: Record<Tone, { bg: string; fg: string; border: string }> = {
  primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
  outline: { bg: colors.surface, fg: colors.primary, border: colors.primary },
  soft: { bg: colors.primaryLight, fg: colors.primary, border: colors.primaryLight },
  danger: { bg: colors.surface, fg: colors.danger, border: colors.danger },
  dangerSolid: { bg: colors.danger, fg: colors.white, border: colors.danger }
};

/** Large (min 52 px) touch target used for every action on the booking screens. */
export function ActionButton({ label, onPress, icon, tone = "primary", loading, disabled, style }: {
  label: string;
  onPress?: () => void;
  icon?: Icon;
  tone?: Tone;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const p = palette[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled || !!loading, busy: !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [styles.base, { backgroundColor: p.bg, borderColor: p.border }, (disabled || loading) && { opacity: 0.55 }, pressed && { opacity: 0.85 }, style]}
    >
      {loading ? <ActivityIndicator color={p.fg} /> : icon ? <MaterialCommunityIcons name={icon} size={20} color={p.fg} /> : null}
      <Text style={[styles.label, { color: p.fg }]} numberOfLines={2}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 52, borderRadius: 16, borderWidth: 1.5, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  label: { fontSize: 16, fontWeight: "800", textAlign: "center", flexShrink: 1 }
});
