import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ui } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;
export const MAX_WIDTH = 560; // keeps the layout phone-shaped on tablets and desktop browsers

/** Safe area, fixed header, scrolling body and a sticky bottom bar, all kept to a phone-width column. */
export function BookingFrame({ header, children, footer, resetKey }: { header: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode; resetKey?: unknown }) {
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollView>(null);
  useEffect(() => { scroller.current?.scrollTo({ y: 0, animated: false }); }, [resetKey]);
  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <View style={s.column}>{header}</View>
      <ScrollView ref={scroller} style={s.flex} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <View style={[s.column, s.body]}>{children}</View>
      </ScrollView>
      {footer ? (
        <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={[s.column, s.footerInner]}>{footer}</View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const noticeTone = {
  info: { bg: ui.primaryTint, fg: ui.primary, icon: "information-outline" as Icon },
  warn: { bg: ui.amberBg, fg: ui.amber, icon: "alert-outline" as Icon },
  error: { bg: ui.redBg, fg: ui.red, icon: "alert-circle-outline" as Icon },
  success: { bg: ui.greenBg, fg: ui.green, icon: "check-circle-outline" as Icon }
};

export function Notice({ tone = "info", title, children, style }: { tone?: keyof typeof noticeTone; title?: string; children?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const t = noticeTone[tone];
  return (
    <View accessibilityRole={tone === "error" ? "alert" : undefined} style={[s.notice, { backgroundColor: t.bg }, style]}>
      <MaterialCommunityIcons name={t.icon} size={24} color={t.fg} />
      <View style={s.flex}>
        {title ? <Text style={[s.noticeTitle, { color: t.fg }]}>{title}</Text> : null}
        {typeof children === "string" ? <Text style={s.noticeText}>{children}</Text> : children}
      </View>
    </View>
  );
}

/** A selectable card (radio look) with a title, optional description and a right-hand slot. */
export function ChoiceCard({ title, sub, right, selected, disabled, onPress, icon, multi }: {
  title: string; sub?: string; right?: React.ReactNode; selected?: boolean; disabled?: boolean; onPress?: () => void; icon?: Icon; multi?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={multi ? "checkbox" : "radio"}
      accessibilityState={{ selected: !!selected, checked: !!selected, disabled: !!disabled }}
      style={({ pressed }) => [s.choice, selected && s.choiceOn, disabled && s.choiceOff, pressed && { opacity: 0.9 }]}
    >
      {icon ? (
        <View style={[s.choiceIcon, selected && { backgroundColor: ui.primary }]}>
          <MaterialCommunityIcons name={icon} size={24} color={selected ? ui.card : ui.primary} />
        </View>
      ) : null}
      <View style={s.flex}>
        <Text style={s.choiceTitle}>{title}</Text>
        {sub ? <Text style={s.choiceSub}>{sub}</Text> : null}
      </View>
      {right}
      <View style={[multi ? s.check : s.radio, selected && s.markOn]}>
        {selected ? <MaterialCommunityIcons name={multi ? "check" : "circle"} size={multi ? 18 : 10} color={ui.card} /> : null}
      </View>
    </Pressable>
  );
}

export function Heading({ children, hint }: { children: string; hint?: string }) {
  return (
    <View style={s.heading}>
      <Text style={s.headingText}>{children}</Text>
      {hint ? <Text style={s.headingHint}>{hint}</Text> : null}
    </View>
  );
}

export function Loading() {
  return <View style={s.loading}><ActivityIndicator color={ui.primary} size="large" /></View>;
}

/** Large pill button used for secondary actions. */
export function ActionButton({ title, onPress, icon, tone = "primary", disabled }: { title: string; onPress: () => void; icon?: Icon; tone?: "primary" | "outline" | "danger"; disabled?: boolean }) {
  const fg = tone === "primary" ? ui.card : tone === "danger" ? ui.red : ui.primary;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [s.action, tone === "primary" && { backgroundColor: ui.primary, borderColor: ui.primary }, tone === "danger" && { borderColor: ui.redBorder }, disabled && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={22} color={fg} /> : null}
      <Text style={[s.actionText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export const sharedStyles = StyleSheet.create({
  card: { backgroundColor: ui.card, borderRadius: 18, borderWidth: 1, borderColor: ui.border, padding: 16, gap: 12 },
  label: { fontSize: 14, fontWeight: "800", color: ui.textSoft, textTransform: "uppercase", letterSpacing: 0.3 },
  input: { minHeight: 56, borderRadius: 14, backgroundColor: ui.card, borderWidth: 1, borderColor: ui.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: ui.text, textAlignVertical: "top" },
  body: { fontSize: 16, lineHeight: 23, color: ui.textSoft },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: { minHeight: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: ui.card, borderWidth: 1, borderColor: ui.border, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: ui.navy, borderColor: ui.navy },
  chipOff: { backgroundColor: ui.grey, opacity: 0.6 },
  chipText: { fontSize: 16, fontWeight: "700", color: ui.text },
  chipTextOn: { color: ui.card }
});

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: ui.bg },
  flex: { flex: 1 },
  column: { width: "100%", maxWidth: MAX_WIDTH, alignSelf: "center" },
  scroll: { paddingBottom: 28 },
  body: { paddingHorizontal: 16 },
  footer: { backgroundColor: ui.card, borderTopWidth: 1, borderTopColor: ui.border, paddingTop: 12 },
  footerInner: { paddingHorizontal: 16, gap: 10 },
  notice: { flexDirection: "row", gap: 12, padding: 14, borderRadius: 16, alignItems: "flex-start" },
  noticeTitle: { fontSize: 16, fontWeight: "800", marginBottom: 2 },
  noticeText: { fontSize: 15, lineHeight: 22, color: ui.text },
  choice: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, minHeight: 64, borderRadius: 18, backgroundColor: ui.card, borderWidth: 1, borderColor: ui.border },
  choiceOn: { backgroundColor: ui.primaryTint, borderColor: ui.primary, borderWidth: 1.5 },
  choiceOff: { opacity: 0.5 },
  choiceIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center" },
  choiceTitle: { fontSize: 17, fontWeight: "800", color: ui.text },
  choiceSub: { fontSize: 14.5, lineHeight: 20, color: ui.textSoft, marginTop: 2 },
  radio: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: ui.dash, alignItems: "center", justifyContent: "center" },
  check: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: ui.dash, alignItems: "center", justifyContent: "center" },
  markOn: { backgroundColor: ui.primary, borderColor: ui.primary },
  heading: { marginTop: 22, marginBottom: 10, gap: 2 },
  headingText: { fontSize: 20, fontWeight: "800", color: ui.text },
  headingHint: { fontSize: 15, lineHeight: 21, color: ui.textSoft },
  loading: { padding: 40, alignItems: "center" },
  action: { minHeight: 52, borderRadius: 16, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", backgroundColor: ui.card, borderWidth: 1.5, borderColor: ui.primary, paddingHorizontal: 16 },
  actionText: { fontSize: 16, fontWeight: "800" }
});
