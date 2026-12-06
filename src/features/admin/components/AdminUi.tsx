import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { BackButton } from "@/components/ui/BackButton";
import { colors } from "@/theme/colors";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Page frame with a back button, a title and an optional right-hand action. */
export function AdminFrame({ title, onBack, right, children }: React.PropsWithChildren<{ title: string; onBack?: () => void; right?: React.ReactNode }>) {
  return (
    <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
      <View style={styles.header}>
        {onBack ? (
          <BackButton onPress={onBack} />
        ) : <View style={styles.headerBtn} />}
        <Text style={styles.headerTitle} numberOfLines={1}>{title}</Text>
        <View style={styles.headerBtn}>{right}</View>
      </View>
      {children}
    </SafeAreaView>
  );
}

export function Section({ icon, title, children }: React.PropsWithChildren<{ icon: IconName; title: string }>) {
  return (
    <View style={styles.card}>
      <View style={styles.sectionHead}>
        <MaterialCommunityIcons name={icon} size={20} color={colors.primary} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {children}
    </View>
  );
}

export function Field({ label, value }: { label: string; value?: string | number | null }) {
  const text = value === undefined || value === null || value === "" ? "N/A" : String(value);
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue}>{text}</Text>
    </View>
  );
}

export function StateMessage({ icon, title, body, tone = "info", actionLabel, onAction }: { icon: IconName; title: string; body?: string; tone?: "info" | "error"; actionLabel?: string; onAction?: () => void }) {
  return (
    <View style={styles.empty}>
      <MaterialCommunityIcons name={icon} size={44} color={tone === "error" ? colors.danger : colors.teal} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {body ? <Text style={styles.emptyBody}>{body}</Text> : null}
      {actionLabel ? (
        <Pressable onPress={onAction} accessibilityRole="button" style={styles.viewBtn}>
          <Text style={styles.viewText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export const adminStyles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 32, gap: 14 },
  card: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 18 }
});

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 12, paddingVertical: 10 },
  headerBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  headerTitle: { flex: 1, textAlign: "center", fontSize: 17, fontWeight: "800", color: colors.text },
  card: { backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 18 },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 14 },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  field: { marginBottom: 12 },
  fieldLabel: { fontSize: 11, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 3 },
  fieldValue: { fontSize: 15.5, fontWeight: "700", color: colors.text },
  viewBtn: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.primaryLight, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  viewText: { color: colors.primary, fontWeight: "800", fontSize: 13.5 },
  empty: { alignItems: "center", padding: 32, gap: 8 },
  emptyTitle: { fontSize: 17, fontWeight: "800", color: colors.text, textAlign: "center" },
  emptyBody: { fontSize: 14, color: colors.textMuted, textAlign: "center", marginBottom: 6 }
});
