import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ui } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

export const TABS: { name: string; label: string; icon: Icon }[] = [
  { name: "Home", label: "Home", icon: "home-variant-outline" },
  { name: "ScanHome", label: "Scan", icon: "line-scan" },
  { name: "Rekha", label: "Rekha", icon: "account-multiple-outline" },
  { name: "Vault", label: "Vault", icon: "folder-lock-outline" },
  { name: "Profile", label: "Profile", icon: "account-outline" }
];

/** Visual tab bar. Used by the tab navigator and by stack screens that show it (e.g. Scan status). */
export function TabBarView({ active, onPress }: { active: string; onPress: (name: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
      {TABS.map((tab) => {
        const on = tab.name === active;
        return (
          <Pressable key={tab.name} onPress={() => onPress(tab.name)} style={styles.item} accessibilityRole="tab" accessibilityState={{ selected: on }}>
            <View style={[styles.indicator, on && { backgroundColor: ui.primary }]} />
            <MaterialCommunityIcons name={tab.icon} size={26} color={on ? ui.primary : ui.muted} />
            <Text style={[styles.label, { color: on ? ui.primary : ui.muted }]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: ui.border },
  item: { flex: 1, alignItems: "center", paddingTop: 0, paddingBottom: 2 },
  indicator: { height: 3, width: 28, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: "transparent", marginBottom: 9 },
  label: { fontSize: 12, marginTop: 3, fontWeight: "500" }
});
