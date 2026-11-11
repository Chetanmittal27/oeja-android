import React from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Avatar, Card, IconTile, Screen, SectionLabel, type IconName } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { useUiStore } from "@/store/uiStore";

interface Row {
  icon: IconName;
  bg: string;
  fg: string;
  title: string;
  sub: string;
  onPress: () => void;
  danger?: boolean;
  chevron?: boolean;
}

export function ProfileScreen() {
  const open = useOpenRoute();
  const language = useUiStore((s) => s.language);
  const setLanguage = useUiStore((s) => s.setLanguage);

  const account: Row[] = [
    { icon: "account-group-outline", bg: colors.purpleLight, fg: colors.purple, title: "Family & permissions", sub: "4 members", onPress: () => open("Family") },
    { icon: "card-account-details-outline", bg: colors.orangeLight, fg: colors.orange, title: "ABHA", sub: "Linked · sunita.s@abdm", onPress: () => open("Abha") },
    { icon: "shield-check-outline", bg: colors.successLight, fg: colors.success, title: "Privacy & consents", sub: "Research: off · Vault: on", onPress: () => open("Privacy") },
    { icon: "wallet-outline", bg: "#E6EEFC", fg: colors.primary, title: "Payments & invoices", sub: "UPI · 6 invoices", onPress: () => open("RekhaPayment") }
  ];
  const app: Row[] = [
    { icon: "web", bg: "#E6EEFC", fg: colors.primary, title: "Language", sub: "English · हिंदी", onPress: () => setLanguage(language === "en" ? "hi" : "en") },
    { icon: "bell-outline", bg: colors.amberBg, fg: colors.warning, title: "Notifications", sub: "WhatsApp, SMS, push", onPress: () => open("Notifications") },
    { icon: "help-circle-outline", bg: "#DDF3EF", fg: colors.teal, title: "Help & support", sub: "Chat, call 9 AM–9 PM", onPress: () => Alert.alert("Help & support", "Chat or call 9 AM–9 PM.") },
    { icon: "logout", bg: colors.dangerLight, fg: colors.danger, title: "Log out", sub: "", danger: true, chevron: false, onPress: () => open("Welcome") }
  ];

  const renderRow = (r: Row) => (
    <Pressable key={r.title} onPress={r.onPress} style={styles.row} accessibilityRole="button">
      <IconTile icon={r.icon} bg={r.bg} fg={r.fg} size={44} radius={14} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowTitle, r.danger && { color: colors.danger }]}>{r.title}</Text>
        {r.sub ? <Text style={styles.rowSub}>{r.sub}</Text> : null}
      </View>
      {r.chevron === false ? null : <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />}
    </Pressable>
  );

  return (
    <Screen inTabs>
      <View style={{ height: 12 }} />
      <Card style={styles.profile}>
        <Avatar letter="S" bg={colors.purpleLight} fg={colors.purple} size={64} />
        <View style={{ flex: 1 }}>
          <Text style={styles.name}>Sunita Sharma</Text>
          <Text style={styles.meta}>+91 98110 2•••47 · 62 · F</Text>
          <Text style={styles.id}>Oeja ID OJ-4821-7730</Text>
        </View>
        <Pressable style={styles.qr} onPress={() => Alert.alert("Oeja ID", "OJ-4821-7730")} accessibilityLabel="Show QR code">
          <MaterialCommunityIcons name="qrcode" size={28} color={colors.text} />
        </Pressable>
      </Card>

      <LinearGradient colors={["#4B55D6", "#6B5CE7"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.plan}>
        <MaterialCommunityIcons name="crown-outline" size={34} color="#fff" />
        <View style={{ flex: 1 }}>
          <Text style={styles.planTitle}>Family Plan</Text>
          <Text style={styles.planSub}>Renews 14 Nov · 1 doctor call left</Text>
        </View>
        <Pressable style={styles.manage} onPress={() => open("Plans")} accessibilityRole="button">
          <Text style={styles.manageText}>Manage</Text>
        </Pressable>
      </LinearGradient>

      <SectionLabel>Account</SectionLabel>
      <Card divided>{account.map(renderRow)}</Card>

      <SectionLabel>App</SectionLabel>
      <Card divided>{app.map(renderRow)}</Card>

      <Text style={styles.version}>Oeja v1.0 · Made in Delhi</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 20 },
  name: { fontSize: 21, fontWeight: "800", color: colors.text },
  meta: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  id: { fontSize: 13.5, fontWeight: "800", color: colors.primary, marginTop: 6 },
  qr: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center" },
  plan: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: 18, padding: 16, marginTop: 16 },
  planTitle: { fontSize: 19, fontWeight: "800", color: "#fff" },
  planSub: { fontSize: 12.5, color: "rgba(255,255,255,0.85)", marginTop: 3 },
  manage: { backgroundColor: "#fff", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 9 },
  manageText: { fontSize: 14, fontWeight: "800", color: colors.indigo },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 13 },
  rowTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  rowSub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  version: { textAlign: "center", fontSize: 12.5, color: colors.muted, marginTop: 18, marginBottom: 6 }
});
