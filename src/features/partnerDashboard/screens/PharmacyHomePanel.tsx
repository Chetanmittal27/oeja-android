import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard, InfoBanner, PageTitle, SectionHeader, portalStyles, serif } from "@/components/portal/PortalUi";
import { hoursLabel, partnerService, type PartnerProfile } from "@/features/partnerDashboard/services/partnerService";
import { MAX_STOCK, pharmacyService, type PharmacyOperations } from "../services/pharmacyService";
import type { PartnerTab, PortalConfig, RequestStatus } from "@/features/partnerDashboard/config/partnerPortal";
import { PharmacyOrderCard } from "./PharmacyOrdersPanel";
import { colors } from "@/theme/colors";

interface Props {
  profile: PartnerProfile;
  config: PortalConfig;
  onProfile: (p: PartnerProfile) => void;
  go: (tab: PartnerTab) => void;
  data: PharmacyOperations;
  saving: boolean;
  run: (write: () => Promise<unknown>) => Promise<boolean>;
  update: (id: string, status: Exclude<RequestStatus, "new">) => void;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const PIPELINE: { status: RequestStatus; icon: IconName }[] = [
  { status: "new", icon: "inbox-arrow-down-outline" },
  { status: "accepted", icon: "package-variant" },
  { status: "progress", icon: "check-circle-outline" },
  { status: "done", icon: "truck-check-outline" }
];

/** Pharmacy / chemist dashboard: today's orders, home delivery, the order pipeline, low-stock alerts and new orders. */
export function PharmacyHomePanel({ profile: p, config, onProfile, go, data, saving, run, update }: Props) {
  const { orders, stock, homeDeliveryAvailable: delivery } = data;

  const by = (st: RequestStatus) => orders.filter((o) => o.status === st);
  const fresh = by("new");
  const toPack = by("accepted");
  const nextToPack = toPack[0];
  const low = stock.filter((i) => i.quantity < i.reorderLevel);
  const toggleDelivery = () => void run(async () => onProfile(await partnerService.setHomeDelivery(!delivery, p)));

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon="pill" eyebrow={config.eyebrow} title={p.clinicName || "Your pharmacy"} subtitle={config.tagline} />

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>OPEN ORDERS</Text>
        <View style={styles.heroRow}>
          <View style={styles.heroCell}>
            <Text style={styles.heroValue}>{fresh.length}</Text>
            <Text style={styles.heroCaption}>Waiting for you</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroCell}>
            <Text style={styles.heroValue}>{toPack.length}</Text>
            <Text style={styles.heroCaption}>To pack</Text>
          </View>
        </View>
        <Text style={styles.heroHours}>Open: {hoursLabel(p.operatingHours)}</Text>
      </View>

      <GlassCard>
        <View style={styles.row}>
          <View style={[styles.dot, { backgroundColor: delivery ? colors.adminTeal : colors.trackOff }]} />
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Home delivery</Text>
            <Text style={styles.muted}>{delivery ? "You can record orders for delivery or pickup." : "New orders are available for store pickup."}</Text>
          </View>
        </View>
        <Pressable onPress={toggleDelivery} disabled={saving} accessibilityRole="button" style={[styles.btn, { backgroundColor: delivery ? colors.danger : colors.adminBlue }, saving && { opacity: 0.6 }]}>
          <Text style={styles.btnText}>{delivery ? "TURN OFF DELIVERY" : "TURN ON DELIVERY"}</Text>
        </Pressable>
      </GlassCard>

      <SectionHeader icon="timeline-check-outline" title="Order pipeline" />
      <View style={styles.pipeline}>
        {PIPELINE.map(({ status, icon }) => (
          <Pressable key={status} onPress={() => go("requests")} accessibilityRole="button" accessibilityLabel={`${config.requests.status[status]}: ${by(status).length}`} style={({ pressed }) => [styles.stage, pressed && { opacity: 0.85 }]}>
            <View style={styles.stageIcon}><MaterialCommunityIcons name={icon} size={18} color={colors.adminTeal} /></View>
            <Text style={styles.stageValue}>{by(status).length}</Text>
            <Text style={styles.stageLabel} numberOfLines={2}>{config.requests.status[status]}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader icon="package-variant" title="Next order to pack" />
      {nextToPack ? (
        <PharmacyOrderCard order={nextToPack} config={config} saving={saving} update={update} />
      ) : (
        <GlassCard><Text style={styles.emptyText}>No accepted orders are waiting to be packed.</Text></GlassCard>
      )}

      <SectionHeader icon="alert-outline" title="Low stock" right={low.length ? `${low.length} ITEM${low.length === 1 ? "" : "S"}` : undefined} />
      {low.length === 0 ? (
        <InfoBanner>{stock.length ? "No items below the reorder level." : "Add medicines from the Stock tab."}</InfoBanner>
      ) : (
        <GlassCard>
          {low.slice(0, 3).map((i, index) => (
            <View key={i._id} style={[styles.lowRow, index > 0 && styles.lowDivider]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.lowName}>{i.name}</Text>
                <Text style={styles.muted}>{i.quantity} left · reorder below {i.reorderLevel}</Text>
              </View>
              <Pressable disabled={saving || i.quantity > MAX_STOCK - 10} onPress={() => void run(() => pharmacyService.adjustStock(i, 10))}
                accessibilityRole="button" accessibilityLabel={`Add 10 ${i.name}`} style={styles.restock}>
                <MaterialCommunityIcons name="plus" size={14} color={colors.adminBlue} />
                <Text style={styles.restockText}>10</Text>
              </Pressable>
            </View>
          ))}
          <Pressable onPress={() => go("stock")} accessibilityRole="button" style={styles.seeAll}>
            <Text style={styles.seeAllText}>Open stock</Text>
            <MaterialCommunityIcons name="arrow-right" size={14} color={colors.adminBlue} />
          </Pressable>
        </GlassCard>
      )}

      <SectionHeader icon="inbox-arrow-down-outline" title="New orders" right={fresh.length > 2 ? `+${fresh.length - 2} MORE` : undefined} />
      {fresh.length === 0 ? <Text style={styles.empty}>No new orders right now.</Text> : fresh.slice(0, 2).map((order) =>
        <PharmacyOrderCard key={order._id} order={order} config={config} saving={saving} update={update} />)}
      {fresh.length > 0 ? (
        <Pressable onPress={() => go("requests")} accessibilityRole="button" style={styles.seeAll}>
          <Text style={styles.seeAllText}>View all orders</Text>
          <MaterialCommunityIcons name="arrow-right" size={14} color={colors.adminBlue} />
        </Pressable>
      ) : null}

    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 18, padding: 18, backgroundColor: colors.adminNavy },
  heroLabel: { fontSize: 10.5, fontWeight: "800", letterSpacing: 1.4, color: colors.adminPillLine },
  heroRow: { flexDirection: "row", alignItems: "center", marginTop: 12 },
  heroCell: { flex: 1 },
  heroDivider: { width: 1, alignSelf: "stretch", backgroundColor: "rgba(255,255,255,0.18)", marginHorizontal: 16 },
  heroValue: { fontFamily: serif, fontSize: 38, fontWeight: "700", color: colors.white },
  heroCaption: { fontSize: 12.5, color: colors.adminPillLine },
  heroHours: { fontSize: 12, color: colors.adminPillLine, marginTop: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  cardTitle: { fontFamily: serif, fontSize: 18, fontWeight: "700", color: colors.adminNavy },
  muted: { fontSize: 13, color: colors.adminTextSoft, marginTop: 2, lineHeight: 18 },
  btn: { height: 46, borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 14 },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 13, letterSpacing: 1 },
  pipeline: { flexDirection: "row", gap: 8 },
  stage: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.adminLine, padding: 10, alignItems: "center", gap: 3 },
  stageIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.adminTealSoft, alignItems: "center", justifyContent: "center" },
  stageValue: { fontFamily: serif, fontSize: 24, fontWeight: "700", color: colors.adminGold },
  stageLabel: { fontSize: 10.5, fontWeight: "700", color: colors.adminTextSoft, textAlign: "center" },
  lowRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  lowDivider: { borderTopWidth: 1, borderTopColor: colors.adminLineSoft },
  lowName: { fontSize: 14.5, fontWeight: "800", color: colors.adminNavy },
  restock: { flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 12, height: 34, borderRadius: 9, backgroundColor: colors.adminBlueSoft, borderWidth: 1, borderColor: colors.adminLine },
  restockText: { fontSize: 13, fontWeight: "800", color: colors.adminBlue },
  emptyText: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center" },
  empty: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center", paddingVertical: 10 },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8 },
  seeAllText: { fontSize: 13, fontWeight: "700", color: colors.adminBlue },
});
