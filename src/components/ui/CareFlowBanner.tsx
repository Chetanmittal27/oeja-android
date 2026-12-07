import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import type { IconName } from "./IconTile";

export function CareFlowBanner({ title, subtitle, icon, children }: {
  title: string;
  subtitle?: string;
  icon: IconName;
  children?: ReactNode;
}) {
  return (
    <View style={styles.banner}>
      <View style={styles.heading}>
        <View style={styles.copy}>
          <Text style={styles.title} accessibilityRole="header">{title}</Text>
          {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
        <View style={styles.icon}><MaterialCommunityIcons name={icon} size={27} color={colors.white} /></View>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { padding: 18, borderRadius: 20, gap: 16, marginBottom: 12, backgroundColor: colors.primaryDark },
  heading: { flexDirection: "row", alignItems: "center", gap: 12 },
  copy: { flex: 1, gap: 5 },
  title: { color: colors.white, fontSize: 25, fontWeight: "800" },
  subtitle: { color: colors.primaryLight, fontSize: 14, lineHeight: 20 },
  icon: { width: 48, height: 48, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
});
