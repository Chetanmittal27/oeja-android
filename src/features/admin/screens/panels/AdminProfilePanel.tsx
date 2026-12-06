import React from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAuthStore } from "@/features/auth/store/authStore";
import { GlassCard, PageTitle, initialsOf, portalStyles, serif } from "@/features/admin/components/AdminPortalUi";
import { colors } from "@/theme/colors";

export function AdminProfilePanel({ name }: { name: string }) {
  const signOut = useAuthStore((state) => state.signOut);

  const confirmSignOut = () =>
    Alert.alert("Sign out?", "You will need your password and verification code to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: () => void signOut() }
    ]);

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon="account-outline" title="Profile" subtitle="Your admin account on this device." />

      <GlassCard style={styles.identity}>
        <View style={styles.avatar}><Text style={styles.avatarText}>{initialsOf(name)}</Text></View>
        <Text style={styles.name}>{name}</Text>
        <View style={styles.role}>
          <MaterialCommunityIcons name="shield-account-outline" size={13} color={colors.adminPillText} />
          <Text style={styles.roleText}>Administrator</Text>
        </View>
      </GlassCard>

      <Pressable onPress={confirmSignOut} accessibilityRole="button" style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.85 }]}>
        <MaterialCommunityIcons name="logout" size={18} color={colors.danger} />
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  identity: { alignItems: "center", gap: 8, paddingVertical: 24 },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.adminNavy, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.adminLine },
  avatarText: { color: colors.white, fontSize: 24, fontWeight: "800" },
  name: { fontFamily: serif, fontSize: 22, fontWeight: "700", color: colors.adminInk, textAlign: "center" },
  role: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: colors.adminPill, borderWidth: 1, borderColor: colors.adminPillLine },
  roleText: { fontSize: 12, fontWeight: "700", color: colors.adminPillText },
  signOut: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, height: 48, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.adminLine },
  signOutText: { fontSize: 15, fontWeight: "700", color: colors.danger }
});
