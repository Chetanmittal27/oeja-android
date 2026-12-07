import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { colors } from "@/theme/colors";
import type { IconName } from "./IconTile";
import { BackButton } from "./BackButton";

interface Props {
  title: string;
  subtitle?: React.ReactNode;
  /** "back" = arrow, "close" = X, "none" = no button. */
  leading?: "back" | "close" | "none";
  onBack?: () => void;
  right?: React.ReactNode;
  light?: boolean;
}

export function RoundIconButton({
  icon,
  onPress,
  bg = colors.surface,
  fg = colors.text,
  bordered = true,
  size = 40,
  label
}: {
  icon: IconName;
  onPress?: () => void;
  bg?: string;
  fg?: string;
  bordered?: boolean;
  size?: number;
  label?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label ?? icon}
      style={({ pressed }) => [
        styles.btn,
        { width: size, height: size, backgroundColor: bg },
        bordered && styles.btnBorder,
        pressed && { opacity: 0.8 }
      ]}
    >
      <MaterialCommunityIcons name={icon} size={22} color={fg} />
    </Pressable>
  );
}

export function PageHeader({ title, subtitle, leading = "back", onBack, right, light }: Props) {
  const navigation = useNavigation<any>();
  const goBack = () => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate("MainTabs"));
  return (
    <View style={styles.row}>
      {leading === "back" ? <BackButton onPress={onBack ?? goBack} /> : null}
      {leading === "close" ? <BackButton icon="close" label="Close" onPress={onBack ?? goBack} /> : null}
      <View style={styles.copy}>
        <Text style={[styles.title, light && { color: "#fff" }]}>{title}</Text>
        {subtitle ? (
          typeof subtitle === "string" ? <Text style={styles.subtitle}>{subtitle}</Text> : subtitle
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingTop: 10, paddingBottom: 14 },
  copy: { flex: 1 },
  title: { fontSize: 22, lineHeight: 28, fontWeight: "800", color: colors.text },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 1 },
  btn: { borderRadius: 13, alignItems: "center", justifyContent: "center" },
  btnBorder: { borderWidth: 1, borderColor: colors.line }
});
