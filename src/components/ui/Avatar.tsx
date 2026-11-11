import React from "react";
import { StyleSheet, Text, View } from "react-native";

interface Props {
  letter: string;
  bg: string;
  fg: string;
  size?: number;
}

export function Avatar({ letter, bg, fg, size = 48 }: Props) {
  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <Text style={{ color: fg, fontSize: size * 0.4, fontWeight: "800" }}>{letter}</Text>
    </View>
  );
}

const styles = StyleSheet.create({ base: { alignItems: "center", justifyContent: "center" } });
