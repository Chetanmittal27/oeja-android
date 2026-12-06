import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { doctorService } from "@/features/doctor/services/doctorService";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage, adminStyles } from "@/features/admin/components/AdminUi";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const sameDay = (iso: string) => {
  const d = new Date(iso);
  const n = new Date();
  return !Number.isNaN(d.getTime()) && d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
};

export function DoctorHomePanel({ go }: { go: (tab: "schedule" | "patients" | "profile") => void }) {
  const { data, setData, error, loading, refreshing, refresh, retry } = useLoad(async () => {
    const [appointments, patients, profile] = await Promise.all([doctorService.appointments(), doctorService.patients(), doctorService.profile()]);
    return { appointments, patients, profile };
  });
  const [toggling, setToggling] = useState(false);

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
  if (error || !data) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load your dashboard" body={error ?? undefined} actionLabel="Try again" onAction={retry} />;

  const { appointments, patients, profile } = data;
  const today = appointments.filter((a) => sameDay(a.date) && a.status !== "Cancelled").length;
  const pending = appointments.filter((a) => a.status === "Scheduled").length;

  const toggle = async () => {
    if (toggling) return;
    setToggling(true);
    try {
      const isOnline = await doctorService.setOnline(!profile.isOnline);
      setData({ ...data, profile: { ...profile, isOnline } });
    } catch (e) {
      Alert.alert("Couldn't update status", toApiError(e).message);
    } finally {
      setToggling(false);
    }
  };

  const stat = (icon: IconName, label: string, value: number, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} accessibilityRole="button" style={styles.stat}>
      <MaterialCommunityIcons name={icon} size={22} color={colors.primary} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={adminStyles.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <View>
        <Text style={styles.badge}>DOCTOR CARE COMMAND</Text>
        <Text style={styles.welcome}>Welcome{profile.name ? `, Dr. ${profile.name.split(" ")[0]}` : ""}</Text>
      </View>

      <View style={adminStyles.card}>
        <View style={styles.row}>
          <View style={[styles.dot, { backgroundColor: profile.isOnline ? colors.success : colors.trackOff }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>AskDoc status: {profile.isOnline ? "Online" : "Offline"}</Text>
            <Text style={styles.muted}>{profile.isOnline ? "Patients can reach you now." : "You are hidden from AskDoc."}</Text>
          </View>
        </View>
        <Pressable onPress={toggle} disabled={toggling} accessibilityRole="button" style={[styles.btn, { backgroundColor: profile.isOnline ? colors.danger : colors.teal }, toggling && { opacity: 0.6 }]}>
          {toggling ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>{profile.isOnline ? "Go Offline" : "Go Online"}</Text>}
        </Pressable>
      </View>

      <View style={styles.grid}>
        {stat("calendar-today", "Appointments Today", today, () => go("schedule"))}
        {stat("clock-outline", "Pending Requests", pending, () => go("schedule"))}
        {stat("account-group-outline", "Total Patients", patients.length, () => go("patients"))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  badge: { fontSize: 11, fontWeight: "800", letterSpacing: 1.2, color: colors.teal },
  welcome: { fontSize: 26, fontWeight: "800", color: colors.text, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  cardTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  muted: { fontSize: 13.5, color: colors.textMuted, marginTop: 2 },
  btn: { height: 48, borderRadius: 14, alignItems: "center", justifyContent: "center", marginTop: 14 },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 15.5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  stat: { flexGrow: 1, flexBasis: "45%", backgroundColor: colors.surface, borderRadius: 18, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 4 },
  statValue: { fontSize: 28, fontWeight: "800", color: colors.text },
  statLabel: { fontSize: 12.5, fontWeight: "700", color: colors.muted }
});
