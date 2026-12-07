import React from "react";
import { Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;
type Tone = "info" | "warn" | "danger" | "success";

const tones: Record<Tone, { bg: string; fg: string; icon: Icon }> = {
  info: { bg: colors.primaryLight, fg: colors.primaryDark, icon: "information-outline" },
  warn: { bg: colors.warningLight, fg: colors.amberText, icon: "alert-outline" },
  danger: { bg: colors.dangerLight, fg: colors.dangerDark, icon: "alert-circle-outline" },
  success: { bg: colors.successLight, fg: colors.success, icon: "check-circle-outline" }
};

/** Banner for honest status text: what a button really does, what failed, what the backend confirmed. */
export function Notice({ tone = "info", children, title }: { tone?: Tone; title?: string; children: React.ReactNode }) {
  const t = tones[tone];
  return (
    <View style={[styles.notice, { backgroundColor: t.bg }]} accessibilityRole={tone === "danger" || tone === "success" ? "alert" : undefined}>
      <MaterialCommunityIcons name={t.icon} size={22} color={t.fg} />
      <View style={styles.noticeCopy}>
        {title ? <Text style={[styles.noticeTitle, { color: t.fg }]}>{title}</Text> : null}
        <Text style={[styles.noticeText, { color: t.fg }]}>{children}</Text>
      </View>
    </View>
  );
}

export function KeyValue({ k, v, strong, last }: { k: string; v: string; strong?: boolean; last?: boolean }) {
  return (
    <View style={[styles.kv, !last && styles.kvLine]}>
      <Text style={[styles.k, strong && styles.kStrong]}>{k}</Text>
      <Text style={[styles.v, strong && styles.vStrong]} selectable>{v}</Text>
    </View>
  );
}

/** Large red/outlined action for risky or safety buttons. */
export function ActionButton({ label, onPress, icon, tone = "primary", busy, disabled }: {
  label: string; onPress?: () => void; icon?: Icon; tone?: "primary" | "danger" | "outline" | "dangerOutline"; busy?: boolean; disabled?: boolean;
}) {
  const palette = {
    primary: { bg: colors.primary, fg: colors.white, border: colors.primary },
    danger: { bg: colors.danger, fg: colors.white, border: colors.danger },
    outline: { bg: colors.surface, fg: colors.primary, border: colors.primary },
    dangerOutline: { bg: colors.surface, fg: colors.danger, border: colors.danger }
  }[tone];
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!off, busy: !!busy }}
      onPress={off ? undefined : onPress}
      style={({ pressed }) => [styles.btn, { backgroundColor: palette.bg, borderColor: palette.border }, off && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={22} color={palette.fg} /> : null}
      <Text style={[styles.btnLabel, { color: palette.fg }]}>{busy ? "Please wait…" : label}</Text>
    </Pressable>
  );
}

export function Field(props: TextInputProps & { label: string }) {
  const { label, style, ...rest } = props;
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput accessibilityLabel={label} placeholderTextColor={colors.placeholder} style={[styles.input, style]} {...rest} />
    </View>
  );
}

export function Check({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={styles.check}>
      <MaterialCommunityIcons name={checked ? "checkbox-marked" : "checkbox-blank-outline"} size={28} color={checked ? colors.primary : colors.muted} />
      <Text style={styles.checkText}>{children}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  notice: { flexDirection: "row", gap: 10, padding: 14, borderRadius: 14, marginTop: 12 },
  noticeCopy: { flex: 1, gap: 2 },
  noticeTitle: { fontSize: 15, fontWeight: "800" },
  noticeText: { fontSize: 14.5, lineHeight: 21 },
  kv: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 12 },
  kvLine: { borderBottomWidth: 1, borderBottomColor: colors.line },
  k: { flex: 1, fontSize: 15, color: colors.textMuted },
  kStrong: { color: colors.text, fontWeight: "800" },
  v: { fontSize: 15, color: colors.text, fontWeight: "600", textAlign: "right", flexShrink: 1 },
  vStrong: { fontWeight: "800", fontSize: 17 },
  btn: { minHeight: 56, borderRadius: 16, borderWidth: 1.5, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16, paddingVertical: 10 },
  btnLabel: { fontSize: 17, fontWeight: "800", textAlign: "center", flexShrink: 1 },
  field: { marginTop: 14 },
  fieldLabel: { fontSize: 14, fontWeight: "700", color: colors.slate, marginBottom: 6 },
  input: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 14, color: colors.text, fontSize: 16, paddingHorizontal: 14, paddingVertical: 12, minHeight: 52 },
  check: { flexDirection: "row", gap: 12, alignItems: "flex-start", paddingVertical: 10, minHeight: 48 },
  checkText: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.text }
});
