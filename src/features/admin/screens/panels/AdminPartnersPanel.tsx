import React, { useMemo, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView } from "react-native";
import type { MaterialCommunityIcons } from "@expo/vector-icons";
import type { PendingPartner } from "@/features/admin/services/adminService";
import { useAdminStore } from "@/features/admin/store/adminStore";
import { StateMessage } from "@/features/admin/components/AdminUi";
import { ActionButton } from "@/features/admin/components/AdminReviewUi";
import { ApplicationCard, FilterPills, PageTitle, SectionHeader, StatCard, newestFirst, oldestWait, portalStyles, registeredLabel } from "@/features/admin/components/AdminPortalUi";
import type { PendingQueue } from "@/features/admin/screens/AdminHomeScreen";
import { colors } from "@/theme/colors";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const TYPE_ICONS: Record<string, IconName> = {
  Hospital: "hospital-building",
  Clinic: "medical-bag",
  Lab: "flask-outline",
  Pharmacy: "pill",
  Chemist: "pill",
  Ambulance: "ambulance"
};

export const partnerIcon = (type: string): IconName => TYPE_ICONS[type] ?? "domain";

export const partnerMeta = (p: PendingPartner) =>
  [p.partnerType || "Partner", p.address.city, p.officialEmail || p.contact.email].filter(Boolean).join(" • ");

export function AdminPartnersPanel({ queue, onPartner, onActivePartners }: { queue: PendingQueue; onPartner: (id: string) => void; onActivePartners: () => void }) {
  const partners = useAdminStore((state) => state.partners);
  const [filter, setFilter] = useState("All");

  const pending = useMemo(() => newestFirst(partners), [partners]);
  const types = useMemo(() => [...new Set(pending.map((p) => p.partnerType).filter(Boolean))].sort(), [pending]);
  const activeFilter = types.includes(filter) ? filter : "All";
  const shown = activeFilter === "All" ? pending : pending.filter((p) => p.partnerType === activeFilter);
  const wait = oldestWait(pending.map((p) => p.registeredAt));

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll} refreshControl={<RefreshControl refreshing={queue.refreshing} onRefresh={queue.refresh} tintColor={colors.adminBlue} />}>
      <PageTitle icon="domain" title="Partner Verifications" subtitle="Review hospitals, labs, pharmacies and ambulance providers." />
      <ActionButton label="Manage active partners" icon="hospital-building" color={colors.adminBlue} onPress={onActivePartners} />

      <StatCard
        label="PENDING PARTNERS"
        value={queue.loading ? "–" : String(pending.length)}
        caption="Awaiting review"
        attention={pending.length > 0}
        badge={wait ? `Oldest: ${wait}` : undefined}
      />

      <SectionHeader icon="office-building-cog-outline" title="Pending Partner Applications" count={queue.loading ? undefined : `(${pending.length} New)`} right="NEWEST FIRST" />
      {types.length > 1 ? <FilterPills options={types} value={activeFilter} onChange={setFilter} total={pending.length} /> : null}

      {queue.loading ? <ActivityIndicator color={colors.adminBlue} style={{ marginTop: 24 }} /> :
        queue.error ? <StateMessage icon="cloud-alert-outline" tone="error" title="Couldn't load applications" body={queue.error} actionLabel="Retry" onAction={queue.retry} /> :
        shown.length === 0 ? <StateMessage icon="check-decagram-outline" title="All caught up" body="There are no pending partner applications." /> :
        shown.map((p) => (
          <ApplicationCard
            key={p.id}
            icon={partnerIcon(p.partnerType)}
            name={p.orgName || "Unnamed organization"}
            meta={partnerMeta(p)}
            pill={p.licenseNumber ? `Licence: ${p.licenseNumber}` : undefined}
            date={registeredLabel(p.registeredAt)}
            unread
            onPress={() => onPartner(p.id)}
          />
        ))}
    </ScrollView>
  );
}
