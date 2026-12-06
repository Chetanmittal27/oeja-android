import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { adminService, type DoctorRecord } from "@/features/admin/services/adminService";
import { useAdminStore } from "@/features/admin/store/adminStore";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { ApplicationCard, FilterPills, PageTitle, SectionHeader, StatCard, newestFirst, registeredLabel, oldestWait, portalStyles } from "@/features/admin/components/AdminPortalUi";
import type { PendingQueue } from "@/features/admin/screens/AdminHomeScreen";
import { colors } from "@/theme/colors";

const MAX_FILTERS = 6;

export const doctorName = (d: DoctorRecord) => {
  const name = `${d.contact.firstName} ${d.contact.lastName}`.trim() || "Unnamed doctor";
  const degree = d.qualifications.find((q) => q.degree)?.degree;
  return `Dr. ${name}${degree ? `, ${degree}` : ""}`;
};

export const doctorMeta = (d: DoctorRecord) => [d.specialization || "Specialization not given", d.contact.email].filter(Boolean).join(" • ");

/** Most common specializations first, so the filter row matches the queue. */
function topSpecializations(list: DoctorRecord[]) {
  const counts = new Map<string, number>();
  for (const d of list) if (d.specialization) counts.set(d.specialization, (counts.get(d.specialization) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, MAX_FILTERS).map(([s]) => s);
}

export function AdminDoctorsPanel({ queue, onDoctor }: { queue: PendingQueue; onDoctor: (id: string) => void }) {
  const doctors = useAdminStore((state) => state.doctors);
  const [view, setView] = useState<"pending" | "approved">("pending");
  const [filter, setFilter] = useState("All");

  const pending = useMemo(() => newestFirst(doctors), [doctors]);
  const specs = useMemo(() => topSpecializations(pending), [pending]);
  const activeFilter = specs.includes(filter) ? filter : "All";
  const shown = activeFilter === "All" ? pending : pending.filter((d) => d.specialization === activeFilter);
  const wait = oldestWait(pending.map((d) => d.registeredAt));

  return (
    <ScrollView
      contentContainerStyle={portalStyles.scroll}
      refreshControl={view === "pending" ? <RefreshControl refreshing={queue.refreshing} onRefresh={queue.refresh} tintColor={colors.adminBlue} /> : undefined}
    >
      <PageTitle icon="shield-check-outline" title="Doctor Verifications" subtitle="Review and approve medical professional registrations." />

      <StatCard
        label="PENDING DOCTORS"
        value={queue.loading ? "–" : String(pending.length)}
        caption="Awaiting review"
        attention={pending.length > 0}
        badge={wait ? `Oldest: ${wait}` : undefined}
      />

      <View style={styles.segment}>
        {(["pending", "approved"] as const).map((v) => (
          <Pressable key={v} onPress={() => setView(v)} accessibilityRole="tab" accessibilityState={{ selected: view === v }} style={[styles.segBtn, view === v && styles.segOn]}>
            <Text style={[styles.segText, view === v && styles.segTextOn]}>{v === "pending" ? "Pending" : "Approved"}</Text>
          </Pressable>
        ))}
      </View>

      {view === "approved" ? <ApprovedDoctors /> : (
        <>
          <SectionHeader icon="account-clock-outline" title="Pending Doctor Registrations" count={queue.loading ? undefined : `(${pending.length} New)`} right="NEWEST FIRST" />
          {specs.length > 0 ? <FilterPills options={specs} value={activeFilter} onChange={setFilter} total={pending.length} /> : null}

          {queue.loading ? <ActivityIndicator color={colors.adminBlue} style={{ marginTop: 24 }} /> :
            queue.error ? <StateMessage icon="cloud-alert-outline" tone="error" title="Couldn't load registrations" body={queue.error} actionLabel="Retry" onAction={queue.retry} /> :
            shown.length === 0 ? <StateMessage icon="check-decagram-outline" title="All caught up" body="There are no pending doctor registrations." /> :
            shown.map((d) => (
              <ApplicationCard
                key={d.id}
                icon="stethoscope"
                name={doctorName(d)}
                meta={doctorMeta(d)}
                pill={d.registrationNumber ? `Reg: ${d.registrationNumber}` : undefined}
                date={registeredLabel(d.registeredAt)}
                unread
                onPress={() => onDoctor(d.id)}
              />
            ))}
        </>
      )}
    </ScrollView>
  );
}

function ApprovedDoctors() {
  const { data, loading, error, retry } = useLoad(adminService.approvedDoctors);
  if (loading) return <ActivityIndicator color={colors.adminBlue} style={{ marginTop: 24 }} />;
  if (error) return <StateMessage icon="cloud-alert-outline" tone="error" title="Couldn't load approved doctors" body={error} actionLabel="Retry" onAction={retry} />;
  const list = newestFirst(data ?? []);
  return (
    <>
      <SectionHeader icon="check-decagram-outline" title="Approved Doctors" count={`(${list.length})`} />
      {list.length === 0 ? <StateMessage icon="account-search-outline" title="No approved doctors yet" /> : list.map((d) => (
        <ApplicationCard
          key={d.id}
          icon="stethoscope"
          name={doctorName(d)}
          meta={doctorMeta(d)}
          pill={d.registrationNumber ? `Reg: ${d.registrationNumber}` : undefined}
          date={registeredLabel(d.registeredAt)}
        />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: "row", backgroundColor: colors.surface, borderRadius: 10, borderWidth: 1, borderColor: colors.adminLine, padding: 3 },
  segBtn: { flex: 1, alignItems: "center", paddingVertical: 8, borderRadius: 8 },
  segOn: { backgroundColor: colors.adminBlueSoft },
  segText: { fontSize: 13, fontWeight: "600", color: colors.adminTextSoft },
  segTextOn: { color: colors.adminBlue, fontWeight: "800" }
});
