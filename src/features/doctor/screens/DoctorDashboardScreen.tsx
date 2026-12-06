import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "@/features/auth/store/authStore";
import { AdminFrame } from "@/features/admin/components/AdminUi";
import { DoctorHomePanel } from "./DoctorHomePanel";
import { DoctorSchedulePanel } from "./DoctorSchedulePanel";
import { DoctorPatientsPanel } from "./DoctorPatientsPanel";
import { DoctorProfilePanel } from "./DoctorProfilePanel";
import { colors } from "@/theme/colors";

type Tab = "home" | "schedule" | "patients" | "profile";
type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const TABS: { key: Tab; label: string; icon: IconName }[] = [
  { key: "home", label: "Home", icon: "view-dashboard-outline" },
  { key: "schedule", label: "Schedule", icon: "calendar-clock" },
  { key: "patients", label: "Patients", icon: "account-group-outline" },
  { key: "profile", label: "Profile", icon: "stethoscope" }
];
const TITLES: Record<Tab, string> = { home: "Doctor Dashboard", schedule: "My Schedule", patients: "My Patients", profile: "Professional Profile" };

/** Doctor dashboard (replica of the web Doctor area): Home, Schedule, My Patients and Professional Profile. */
export function DoctorDashboardScreen() {
  const signOut = useAuthStore((s) => s.signOut);
  const [tab, setTab] = useState<Tab>("home");

  const confirmSignOut = () =>
    Alert.alert("Sign out?", "You will need your password and an SMS code to sign in again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign out", style: "destructive", onPress: signOut }
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flex: 1 }}>
        <AdminFrame
          title={TITLES[tab]}
          right={<Pressable onPress={confirmSignOut} hitSlop={10} accessibilityRole="button" accessibilityLabel="Sign out"><MaterialCommunityIcons name="logout" size={22} color={colors.primary} /></Pressable>}
        >
          {/* Panels remount on tab change, so each one reloads fresh data. */}
          {tab === "home" ? <DoctorHomePanel go={setTab} /> : null}
          {tab === "schedule" ? <DoctorSchedulePanel /> : null}
          {tab === "patients" ? <DoctorPatientsPanel /> : null}
          {tab === "profile" ? <DoctorProfilePanel /> : null}
        </AdminFrame>
      </View>
      <SafeAreaView edges={["bottom"]} style={styles.bar}>
        {TABS.map((t) => (
          <Pressable key={t.key} onPress={() => setTab(t.key)} accessibilityRole="tab" accessibilityState={{ selected: tab === t.key }} style={styles.item}>
            <MaterialCommunityIcons name={t.icon} size={22} color={tab === t.key ? colors.primary : colors.muted} />
            <Text style={[styles.label, tab === t.key && { color: colors.primary }]}>{t.label}</Text>
          </Pressable>
        ))}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  item: { flex: 1, alignItems: "center", paddingVertical: 8, gap: 2 },
  label: { fontSize: 11.5, fontWeight: "700", color: colors.muted }
});
