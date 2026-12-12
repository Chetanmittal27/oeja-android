import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View, ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { ui } from "@/theme/ui";
import { BackButton } from "@/components/ui/BackButton";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

interface HeaderProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  /** "back" (default) shows an arrow, "close" shows an X, "none" hides the button. */
  leading?: "back" | "close" | "none";
  right?: React.ReactNode;
}

export function SquareButton({ icon, onPress, color = ui.text, label }: { icon: Icon; onPress?: () => void; color?: string; label?: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityState={{ disabled: !onPress }} accessibilityLabel={label ?? icon} style={styles.square}>
      <MaterialCommunityIcons name={icon} size={22} color={color} />
    </Pressable>
  );
}

export function TopBar({ title, subtitle, onBack, leading = "back", right }: HeaderProps) {
  const navigation = useNavigation<any>();
  const goBack = onBack ?? (() => (navigation.canGoBack() ? navigation.goBack() : navigation.navigate("MainTabs")));
  return (
    <View style={styles.topBar}>
      {leading === "back" ? <BackButton onPress={goBack} /> : null}
      {leading === "close" ? <BackButton icon="close" label="Close" onPress={goBack} /> : null}
      <View style={styles.topCopy}>
        {title ? <Text style={styles.topTitle} numberOfLines={1}>{title}</Text> : null}
        {subtitle ? <Text style={styles.topSub} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

interface ScreenProps {
  header?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Content drawn at the top, above the safe-area (e.g. gradient headers). */
  background?: string;
  contentStyle?: ViewStyle;
  scroll?: boolean;
  floating?: React.ReactNode;
  edgeTop?: boolean;
}

/** Standard screen frame: safe area, fixed header, scrolling body, fixed footer. */
export function Screen({ header, children, footer, background = ui.bg, contentStyle, scroll = true, floating, edgeTop = true }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: background }]} edges={edgeTop ? ["top", "left", "right"] : ["left", "right"]}>
      {header}
      {scroll ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[styles.body, contentStyle]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.body, { flex: 1 }, contentStyle]}>{children}</View>
      )}
      {floating}
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 14) }]}>{footer}</View> : null}
    </SafeAreaView>
  );
}

export function PrimaryButton({ title, onPress, disabled, style }: { title: string; onPress: () => void; disabled?: boolean; style?: ViewStyle }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [styles.primaryBtn, disabled && { opacity: 0.45 }, pressed && { opacity: 0.88 }, style]}
    >
      <Text style={styles.primaryLabel}>{title}</Text>
    </Pressable>
  );
}

export function OutlineButton({ title, onPress, style }: { title: string; onPress: () => void; style?: ViewStyle }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.outlineBtn, pressed && { opacity: 0.8 }, style]}>
      <Text style={styles.outlineLabel}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  body: { paddingHorizontal: 16, paddingBottom: 24 },
  footer: { backgroundColor: "#FFFFFF", borderTopWidth: 1, borderTopColor: ui.border, paddingHorizontal: 16, paddingTop: 12 },
  square: {
    width: 40, height: 40, borderRadius: 12, backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: ui.border
  },
  topBar: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  topCopy: { flex: 1 },
  topTitle: { fontSize: 20, fontWeight: "800", color: ui.text, letterSpacing: -0.3 },
  topSub: { fontSize: 12.5, color: ui.muted, marginTop: 1 },
  primaryBtn: {
    height: 52, borderRadius: 16, backgroundColor: ui.primary, alignItems: "center", justifyContent: "center",
    shadowColor: ui.primary, shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 4
  },
  primaryLabel: { color: "#fff", fontSize: 16, fontWeight: "800" },
  outlineBtn: { height: 52, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1.5, borderColor: ui.primary, alignItems: "center", justifyContent: "center" },
  outlineLabel: { color: ui.primary, fontSize: 16, fontWeight: "800" }
});
