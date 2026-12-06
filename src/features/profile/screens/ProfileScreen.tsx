import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Avatar, Card, DataState, IconTile, Screen, SectionLabel, type IconName } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { useUiStore } from "@/store/uiStore";
import { EditProfileSheet } from "@/features/profile/components/EditProfileSheet";
import { useConsents, useFamilyAccess, useFullProfile, usePlans, useSharedWithMe } from "@/features/profile/hooks/profileHooks";

const maskPhone = (p: string) => (p.length > 4 ? `${p.slice(0, 3)}${"•".repeat(Math.max(0, p.length - 5))}${p.slice(-2)}` : p);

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

  const profile = useFullProfile();
  const family = useFamilyAccess();
  const shared = useSharedWithMe();
  const plans = usePlans();
  const consents = useConsents();
  const [editing, setEditing] = useState(false);
  const p = profile.data;

  const familyCount = (family.data?.length ?? 0) + (shared.data?.length ?? 0);
  const familySub = family.isLoading || shared.isLoading ? "" : familyCount > 0 ? `${familyCount} ${familyCount === 1 ? "member" : "members"}` : "No family members";
  const abhaSub = !p ? "" : p.abhaVerified || p.abhaNumber || p.abhaAddress ? `${p.abhaVerified ? "Linked" : "Not verified"}${p.abhaAddress ? ` · ${p.abhaAddress}` : ""}` : "Not linked";
  const consentSub = (consents.data ?? []).map((c) => `${c.purpose === "vault_keep" ? "Vault" : c.purpose === "abha_share" ? "ABHA share" : c.title}: ${c.granted ? "on" : "off"}`).join(" · ");
  const plan = plans.data;
  const planTitle = plan?.hasPlan && plan.current ? plan.current.name : "No active plan";
  const planSub = !plan ? "" : plan.hasPlan ? (plan.status === "grace" ? `Grace period · ${plan.graceDaysRemaining} days left` : `${plan.daysRemaining} days left`) : "See available plans";

  const account: Row[] = [
    { icon: "account-group-outline", bg: colors.purpleLight, fg: colors.purple, title: "Family & permissions", sub: familySub, onPress: () => open("Family") },
    { icon: "card-account-details-outline", bg: colors.orangeLight, fg: colors.orange, title: "ABHA", sub: abhaSub, onPress: () => open("Abha") },
    { icon: "shield-check-outline", bg: colors.successLight, fg: colors.success, title: "Privacy & consents", sub: consentSub, onPress: () => open("Privacy") },
    { icon: "wallet-outline", bg: "#E6EEFC", fg: colors.primary, title: "Payments & invoices", sub: "", onPress: () => open("RekhaPayment") }
  ];
  const app: Row[] = [
    { icon: "web", bg: "#E6EEFC", fg: colors.primary, title: "Language", sub: "English · हिंदी", onPress: () => setLanguage(language === "en" ? "hi" : "en") },
    { icon: "bell-outline", bg: colors.amberBg, fg: colors.warning, title: "Notifications", sub: "", onPress: () => open("Notifications") },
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
      <DataState loading={profile.isLoading} error={profile.isError} empty={!p} emptyMessage="No profile available." onRetry={() => profile.refetch()}>
        {p ? (
          <>
            <Card style={styles.profile}>
              <Avatar letter={(p.name[0] ?? "?").toUpperCase()} bg={colors.purpleLight} fg={colors.purple} size={64} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{p.name}</Text>
                <Text style={styles.meta}>{[p.phone ? maskPhone(p.phone) : "", p.age !== null ? String(p.age) : "", p.gender ? p.gender.charAt(0).toUpperCase() : ""].filter(Boolean).join(" · ")}</Text>
                {p.email ? <Text style={styles.meta} numberOfLines={1}>{p.email}</Text> : null}
                {p.oejaId ? <Text style={styles.id}>Oeja ID {p.oejaId}</Text> : null}
              </View>
              <Pressable style={styles.qr} onPress={() => setEditing(true)} accessibilityLabel="Edit profile">
                <MaterialCommunityIcons name="pencil-outline" size={24} color={colors.text} />
              </Pressable>
            </Card>

            <SectionLabel>Health details</SectionLabel>
            <Card divided>
              {[
                ["Blood group", p.bloodGroup || "Not recorded"],
                ["Allergies", p.allergies.length ? p.allergies.join(", ") : "None recorded"],
                ["Emergency contact", p.emergencyContact ? [p.emergencyContact.name, p.emergencyContact.relationship, p.emergencyContact.phone].filter(Boolean).join(" · ") : "Not recorded"],
                ["ABHA number", p.abhaNumber || "Not linked"],
                ["Medical history", p.medicalHistory || "Not recorded"]
              ].map(([k, v]) => (
                <View key={k} style={styles.detail}>
                  <Text style={styles.rowSub}>{k}</Text>
                  <Text style={styles.detailValue}>{v}</Text>
                </View>
              ))}
            </Card>
            <EditProfileSheet visible={editing} onClose={() => setEditing(false)} profile={p} />
          </>
        ) : null}
      </DataState>

      <LinearGradient colors={["#4B55D6", "#6B5CE7"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.plan}>
        <MaterialCommunityIcons name="crown-outline" size={34} color="#fff" />
        <View style={{ flex: 1 }}>
          <Text style={styles.planTitle}>{planTitle}</Text>
          {planSub ? <Text style={styles.planSub}>{planSub}</Text> : null}
        </View>
        <Pressable style={styles.manage} onPress={() => open("Plans")} accessibilityRole="button">
          <Text style={styles.manageText}>{plan?.hasPlan ? "Manage" : "View"}</Text>
        </Pressable>
      </LinearGradient>

      <SectionLabel>Account</SectionLabel>
      <Card divided>{account.map(renderRow)}</Card>

      <SectionLabel>App</SectionLabel>
      <Card divided>{app.map(renderRow)}</Card>

      <Text style={styles.version}>Oeja v1.0</Text>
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
  detail: { paddingHorizontal: 16, paddingVertical: 12 },
  detailValue: { fontSize: 15, fontWeight: "700", color: colors.text, marginTop: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 13 },
  rowTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  rowSub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  version: { textAlign: "center", fontSize: 12.5, color: colors.muted, marginTop: 18, marginBottom: 6 }
});
