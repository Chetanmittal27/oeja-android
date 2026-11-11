import React from "react";
import { StyleProp, StyleSheet, Text, TextStyle } from "react-native";
import { colors } from "@/theme/colors";

export function SectionLabel({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.label, style]}>{children}</Text>;
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: "700", color: colors.slate, marginTop: 20, marginBottom: 10 }
});
