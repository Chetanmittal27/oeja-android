import React from "react";
import { StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native";

interface Props {
  label: string;
  bg: string;
  color: string;
  style?: StyleProp<ViewStyle>;
  size?: number;
}

export function Pill({ label, bg, color, style, size = 12 }: Props) {
  return (
    <View style={[styles.pill, { backgroundColor: bg }, style]}>
      <Text style={[styles.text, { color, fontSize: size }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, alignSelf: "flex-start" },
  text: { fontWeight: "700" }
});
