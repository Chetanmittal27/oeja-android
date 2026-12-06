import React from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { adminService } from "@/features/admin/services/adminService";
import { useAdminStore } from "@/features/admin/store/adminStore";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { GlassCard, PageTitle, SectionHeader, portalStyles, serif } from "@/features/admin/components/AdminPortalUi";
import { colors } from "@/theme/colors";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const CHART_HEIGHT = 120;

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

/** Platform figures from GET /analytics/admin-stats plus the live verification queue. */
export function AdminReportsPanel() {
  const { data, loading, error, refreshing, refresh, retry } = useLoad(adminService.stats);
  const pendingDoctors = useAdminStore((state) => state.doctors.length);
  const pendingPartners = useAdminStore((state) => state.partners.length);

  const counts = new Map((data?.appointmentsByMonth ?? []).map((r) => [r.month, r.count]));
  const bars = MONTHS.map((label, i) => ({ label, count: counts.get(i + 1) ?? 0 }));
  const peak = Math.max(1, ...bars.map((b) => b.count));

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.adminBlue} />}>
      <PageTitle icon="chart-box-outline" title="Platform Reports" subtitle="Live figures from the SwasthSetu backend." />

      {loading ? <ActivityIndicator color={colors.adminBlue} style={{ marginTop: 24 }} /> :
        error ? <StateMessage icon="cloud-alert-outline" tone="error" title="Couldn't load reports" body={error} actionLabel="Retry" onAction={retry} /> : data ? (
        <>
          <View style={styles.grid}>
            <Metric icon="account-multiple-outline" label="TOTAL USERS" value={data.totalUsers} />
            <Metric icon="calendar-check-outline" label="APPOINTMENTS" value={data.totalAppointments} />
            <Metric icon="stethoscope" label="PENDING DOCTORS" value={pendingDoctors} gold />
            <Metric icon="domain" label="PENDING PARTNERS" value={pendingPartners} gold />
          </View>

          <SectionHeader icon="chart-bar" title="Appointments by Month" />
          <GlassCard>
            <View style={styles.chart} accessibilityLabel={`Appointments by month: ${bars.map((b) => `${b.label} ${b.count}`).join(", ")}`}>
              {bars.map((b) => (
                <View key={b.label} style={styles.barCol}>
                  <Text style={styles.barValue}>{b.count > 0 ? b.count : ""}</Text>
                  <View style={[styles.bar, { height: Math.max(2, (b.count / peak) * CHART_HEIGHT) }, b.count === 0 && styles.barEmpty]} />
                  <Text style={styles.barLabel}>{b.label[0]}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.note}>Each month adds up appointments from every year.</Text>
          </GlassCard>
        </>
      ) : null}
    </ScrollView>
  );
}

function Metric({ icon, label, value, gold }: { icon: IconName; label: string; value: number; gold?: boolean }) {
  return (
    <GlassCard style={styles.metric}>
      <MaterialCommunityIcons name={icon} size={18} color={gold ? colors.adminGold : colors.adminTeal} />
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={[styles.metricValue, gold && { color: colors.adminGold }]}>{value.toLocaleString("en-IN")}</Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  metric: { width: "47%", flexGrow: 1, gap: 4, padding: 14 },
  metricLabel: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.9, color: colors.adminOutline, marginTop: 4 },
  metricValue: { fontFamily: serif, fontSize: 28, fontWeight: "700", color: colors.adminNavy },
  chart: { flexDirection: "row", alignItems: "flex-end", gap: 4, height: CHART_HEIGHT + 36 },
  barCol: { flex: 1, alignItems: "center", justifyContent: "flex-end", gap: 4 },
  bar: { width: "70%", borderRadius: 4, backgroundColor: colors.adminBlue },
  barEmpty: { backgroundColor: colors.adminLine },
  barValue: { fontSize: 9, fontWeight: "700", color: colors.adminTextSoft },
  barLabel: { fontSize: 10, fontWeight: "600", color: colors.adminOutline },
  note: { fontSize: 11, color: colors.adminOutline, marginTop: 10 }
});
