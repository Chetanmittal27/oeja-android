import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { ui } from "@/theme/ui";

/** Label on the left, value on the right; renders nothing for an empty value so no field is ever faked. */
export function InfoRow({ label, value, strong }: { label: string; value?: string | null; strong?: boolean }) {
  if (!value) return null;
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, strong && styles.strong]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", justifyContent: "space-between", gap: 16, paddingVertical: 8 },
  label: { fontSize: 14, color: ui.muted, flexShrink: 0, maxWidth: "42%" },
  value: { flex: 1, fontSize: 15, color: ui.text, textAlign: "right", fontWeight: "600" },
  strong: { fontWeight: "800", fontSize: 16 }
});
