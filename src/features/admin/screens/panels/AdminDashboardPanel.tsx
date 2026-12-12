import React, { useMemo } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useAdminStore } from "@/features/admin/store/adminStore";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/store/authStore";
import { partnerDirectoryKey, adminPartnerService } from "@/features/admin/services/adminPartnerService";
import { adminAccessService, approvedUsersKey } from "@/features/admin/services/adminAccessService";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { ApplicationCard, PageTitle, SectionHeader, newestFirst, oldestWait, portalStyles, registeredLabel, serif, type AdminTab } from "@/features/admin/components/AdminPortalUi";
import { doctorMeta, doctorName } from "@/features/admin/screens/panels/AdminDoctorsPanel";
import { partnerIcon, partnerMeta } from "@/features/admin/screens/panels/AdminPartnersPanel";
import type { PendingQueue } from "@/features/admin/screens/AdminHomeScreen";
import { colors } from "@/theme/colors";

const PREVIEW = 3;

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

export function AdminDashboardPanel({ name, queue, onTab, onDoctor, onPartner, onUsers, onActivePartners }: {
  name: string; queue: PendingQueue; onTab: (t: AdminTab) => void; onDoctor: (id: string) => void; onPartner: (id: string) => void; onUsers: () => void; onActivePartners: () => void;
}) {
  const uid = useAuthStore((state) => state.user?.id);
  const active = useQuery({
    queryKey: [...partnerDirectoryKey(uid), "count"],
    queryFn: ({ signal }) => adminPartnerService.directory({ limit: 1 }, signal),
    enabled: !!uid,
  });
  const approved = useQuery({
    queryKey: [...approvedUsersKey(uid), "count"],
    queryFn: async ({ signal }) => (await adminAccessService.directory({ limit: 1 }, signal)).total,
    enabled: !!uid,
  });
  const doctors = useAdminStore((state) => state.doctors);
  const partners = useAdminStore((state) => state.partners);
  const latestDoctors = useMemo(() => newestFirst(doctors).slice(0, PREVIEW), [doctors]);
  const latestPartners = useMemo(() => newestFirst(partners).slice(0, PREVIEW), [partners]);
  const firstName = name.split(/\s+/)[0] || "Admin";

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll} refreshControl={<RefreshControl refreshing={queue.refreshing || active.isRefetching || approved.isRefetching}
      onRefresh={() => { queue.refresh(); void active.refetch(); void approved.refetch(); }} tintColor={colors.adminBlue} />}>
      <PageTitle icon="view-dashboard-outline" title="Admin Command Center" subtitle={`Welcome back, ${firstName}. Manage approvals and active organizations.`} />

      <View style={styles.tiles}>
        <Tile icon="stethoscope" label="PENDING DOCTORS" value={queue.loading ? "–" : String(doctors.length)} wait={oldestWait(doctors.map((d) => d.registeredAt))} onPress={() => onTab("doctors")} />
        <Tile icon="domain" label="PENDING PARTNERS" value={queue.loading ? "–" : String(partners.length)} wait={oldestWait(partners.map((p) => p.registeredAt))} onPress={() => onTab("partners")} />
      </View>
      <View style={styles.tiles}>
        <Tile icon="hospital-building" label="ACTIVE PARTNERS" value={active.data ? String(active.data.total) : "–"}
          caption="Browse hospitals and edit partner profiles" onPress={onActivePartners} />
        <Tile icon="account-check-outline" label="APPROVED USERS" value={approved.data === undefined ? "–" : String(approved.data)}
          caption="Manage approved users" onPress={onUsers} />
      </View>

      {queue.loading ? <ActivityIndicator color={colors.adminBlue} style={{ marginTop: 24 }} /> :
        queue.error ? <StateMessage icon="cloud-alert-outline" tone="error" title="Couldn't load the queue" body={queue.error} actionLabel="Retry" onAction={queue.retry} /> : (
        <>
          <SectionHeader icon="account-clock-outline" title="Latest Doctor Registrations" right={doctors.length > PREVIEW ? `+${doctors.length - PREVIEW} MORE` : undefined} />
          {latestDoctors.length === 0 ? <Empty text="No doctors waiting for review." /> : latestDoctors.map((d) => (
            <ApplicationCard key={d.id} icon="stethoscope" name={doctorName(d)} meta={doctorMeta(d)} pill={d.registrationNumber ? `Reg: ${d.registrationNumber}` : undefined} date={registeredLabel(d.registeredAt)} unread onPress={() => onDoctor(d.id)} />
          ))}
          {doctors.length > PREVIEW ? <SeeAll label="View all doctor registrations" onPress={() => onTab("doctors")} /> : null}

          <SectionHeader icon="office-building-cog-outline" title="Latest Partner Applications" right={partners.length > PREVIEW ? `+${partners.length - PREVIEW} MORE` : undefined} />
          {latestPartners.length === 0 ? <Empty text="No partners waiting for review." /> : latestPartners.map((p) => (
            <ApplicationCard key={p.id} icon={partnerIcon(p.partnerType)} name={p.orgName || "Unnamed organization"} meta={partnerMeta(p)} pill={p.licenseNumber ? `Licence: ${p.licenseNumber}` : undefined} date={registeredLabel(p.registeredAt)} unread onPress={() => onPartner(p.id)} />
          ))}
          {partners.length > PREVIEW ? <SeeAll label="View all partner applications" onPress={() => onTab("partners")} /> : null}
        </>
      )}
    </ScrollView>
  );
}

function Tile({ icon, label, value, wait, caption, onPress }: { icon: IconName; label: string; value: string; wait?: string; caption?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}>
      <View style={styles.tileIcon}><MaterialCommunityIcons name={icon} size={18} color={colors.adminTeal} /></View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileWait}>{caption ?? (wait ? `Oldest waiting ${wait}` : "Nothing waiting")}</Text>
    </Pressable>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <View style={styles.empty}>
      <MaterialCommunityIcons name="check-decagram-outline" size={18} color={colors.adminTeal} />
      <Text style={styles.emptyText}>{text}</Text>
    </View>
  );
}

function SeeAll({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" style={styles.seeAll}>
      <Text style={styles.seeAllText}>{label}</Text>
      <MaterialCommunityIcons name="arrow-right" size={14} color={colors.adminBlue} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: "row", gap: 12 },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.adminLine, padding: 14, gap: 4, shadowColor: colors.adminNavy, shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  tileIcon: { width: 32, height: 32, borderRadius: 9, backgroundColor: colors.adminTealSoft, borderWidth: 1, borderColor: colors.adminTealLine, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  tileLabel: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.9, color: colors.adminOutline },
  tileValue: { fontFamily: serif, fontSize: 32, fontWeight: "700", color: colors.adminGold },
  tileWait: { fontSize: 11, color: colors.adminTextSoft },
  empty: { flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.adminLineSoft },
  emptyText: { fontSize: 13, color: colors.adminTextSoft },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 6 },
  seeAllText: { fontSize: 12.5, fontWeight: "700", color: colors.adminBlue }
});
