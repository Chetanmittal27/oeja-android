import React from "react";
import { Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type { IconName } from "./IconTile";

interface Props {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: "blue" | "green" | "outline" | "soft";
  style?: StyleProp<ViewStyle>;
  height?: number;
}

const palette = {
  blue: { bg: colors.primary, fg: "#fff", border: colors.primary },
  green: { bg: colors.success, fg: "#fff", border: colors.success },
  outline: { bg: colors.surface, fg: colors.primary, border: colors.primary },
  soft: { bg: "#E7EFFC", fg: colors.primary, border: "#E7EFFC" }
} as const;

export function PrimaryButton({ label, onPress, icon, variant = "blue", style, height = 52 }: Props) {
  const p = palette[variant];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!onPress}
      accessibilityState={{ disabled: !onPress }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        { height, backgroundColor: p.bg, borderColor: p.border },
        pressed && { opacity: 0.85 },
        style
      ]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={20} color={p.fg} /> : null}
      <Text style={[styles.label, { color: p.fg }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { borderRadius: 16, borderWidth: 1.5, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 14 },
  label: { fontSize: 16, fontWeight: "800" }
});
