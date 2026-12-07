import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { FilterPills, GlassCard, PageTitle, portalStyles } from "@/components/portal/PortalUi";
import { usePartnerOpsStore, type RequestItem } from "@/features/partnerDashboard/store/partnerOpsStore";
import type { PortalConfig, RequestStatus } from "@/features/partnerDashboard/config/partnerPortal";
import { colors } from "@/theme/colors";

type Filter = "all" | "new" | "active" | "done";

const STATUS_COLOR: Record<RequestStatus, { bg: string; fg: string }> = {
  new: { bg: colors.adminGoldSoft, fg: colors.adminGold },
  accepted: { bg: colors.adminPill, fg: colors.adminPillText },
  progress: { bg: colors.adminPill, fg: colors.adminBlue },
  done: { bg: colors.adminTealSoft, fg: colors.adminTeal },
  declined: { bg: colors.dangerLight, fg: colors.danger }
};

/** One request / order / trip with the button that moves it to the next stage. */
export function RequestCard({ item, config }: { item: RequestItem; config: PortalConfig }) {
  const advance = usePartnerOpsStore((s) => s.advance);
  const decline = usePartnerOpsStore((s) => s.decline);
  return <RequestDetailsCard item={item} config={config} onAdvance={() => advance(config.kind, item.id)} onDecline={() => decline(config.kind, item.id)} />;
}

export function RequestDetailsCard({ item, config, onAdvance, onDecline, disabled, completeLabel }: {
  item: RequestItem; config: PortalConfig; onAdvance: () => void; onDecline: () => void;
  disabled?: boolean; completeLabel?: string;
}) {
  const c = STATUS_COLOR[item.status];
  const label = item.status === "new" ? config.requests.action.new : item.status === "accepted" ? config.requests.action.accepted : item.status === "progress" ? completeLabel ?? config.requests.action.progress : null;

  return (
    <GlassCard>
      <View style={styles.top}>
        <View style={[styles.icon, item.urgent && { backgroundColor: colors.dangerLight }]}>
          <MaterialCommunityIcons name={item.urgent ? "alert-outline" : config.icon} size={20} color={item.urgent ? colors.danger : colors.adminTeal} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{item.title}</Text>
          <Text style={styles.sub}>{item.subtitle}</Text>
        </View>
        <Text style={[styles.status, { backgroundColor: c.bg, color: c.fg }]}>{config.requests.status[item.status].toUpperCase()}</Text>
      </View>
      <View style={styles.metaRow}>
        <Text style={styles.meta}>{item.meta}</Text>
        <Text style={styles.time}>{item.time}</Text>
      </View>
      {item.urgent && item.status === "new" ? <Text style={styles.urgent}>URGENT</Text> : null}
      {label ? (
        <View style={styles.actions}>
          {item.status === "new" ? (
            <Pressable onPress={onDecline} disabled={disabled} accessibilityRole="button" accessibilityLabel={`Decline ${item.title}`} style={[styles.btn, styles.btnGhost, disabled && styles.disabled]}>
              <Text style={[styles.btnText, { color: colors.danger }]}>DECLINE</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={onAdvance} disabled={disabled} accessibilityRole="button" accessibilityLabel={`${label}: ${item.title}`} style={[styles.btn, { flex: 1 }, disabled && styles.disabled]}>
            <MaterialCommunityIcons name="check" size={16} color={colors.white} />
            <Text style={styles.btnText}>{label.toUpperCase()}</Text>
          </Pressable>
        </View>
      ) : null}
    </GlassCard>
  );
}

export function PartnerRequestsPanel({ config }: { config: PortalConfig }) {
  const items = usePartnerOpsStore((s) => s.requests[config.kind]);
  const [filter, setFilter] = useState<Filter>("all");

  const groups = useMemo(() => ({
    all: items,
    new: items.filter((i) => i.status === "new"),
    active: items.filter((i) => i.status === "accepted" || i.status === "progress"),
    done: items.filter((i) => i.status === "done" || i.status === "declined")
  }), [items]);

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon={config.icon} title={config.requests.title} subtitle={config.requests.subtitle} />
      <FilterPills
        value={filter}
        onChange={(v) => setFilter(v as Filter)}
        options={[
          { value: "all", label: "All", count: groups.all.length },
          { value: "new", label: "New", count: groups.new.length, dot: colors.adminGold },
          { value: "active", label: "In progress", count: groups.active.length, dot: colors.adminBlue },
          { value: "done", label: "Closed", count: groups.done.length, dot: colors.adminTeal }
        ]}
      />
      {groups[filter].length === 0 ? <Text style={styles.empty}>{config.requests.emptyText}</Text> : groups[filter].map((r) => <RequestCard key={r.id} item={r} config={config} />)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.adminTealSoft, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 15, fontWeight: "800", color: colors.adminNavy },
  sub: { fontSize: 13, color: colors.adminTextSoft, marginTop: 2 },
  status: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.6, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: "hidden" },
  metaRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.adminLineSoft },
  meta: { flex: 1, fontSize: 12.5, color: colors.adminTextSoft },
  time: { fontSize: 12, color: colors.adminOutline },
  urgent: { marginTop: 8, alignSelf: "flex-start", fontSize: 10, fontWeight: "800", letterSpacing: 1, color: colors.danger },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { height: 46, borderRadius: 10, backgroundColor: colors.adminBlue, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 16 },
  btnGhost: { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.danger },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 12.5, letterSpacing: 1 },
  disabled: { opacity: 0.55 },
  empty: { textAlign: "center", fontSize: 14, color: colors.adminTextSoft, paddingVertical: 28 }
});
