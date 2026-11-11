import React from "react";
import { StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

interface Props {
  icon: IconName;
  bg: string;
  fg: string;
  size?: number;
  iconSize?: number;
  radius?: number;
}

export function IconTile({ icon, bg, fg, size = 42, iconSize = 22, radius = 13 }: Props) {
  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: radius, backgroundColor: bg }]}>
      <MaterialCommunityIcons name={icon} size={iconSize} color={fg} />
    </View>
  );
}

const styles = StyleSheet.create({ base: { alignItems: "center", justifyContent: "center" } });
