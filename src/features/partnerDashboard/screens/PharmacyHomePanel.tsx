import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard, InfoBanner, PageTitle, SectionHeader, portalStyles, serif } from "@/components/portal/PortalUi";
import { hoursLabel, partnerService, type PartnerProfile } from "@/features/partnerDashboard/services/partnerService";
import { usePartnerOpsStore } from "@/features/partnerDashboard/store/partnerOpsStore";
import type { PartnerTab, PortalConfig, RequestStatus } from "@/features/partnerDashboard/config/partnerPortal";
import { RequestCard } from "./PartnerRequestsPanel";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

interface Props {
  profile: PartnerProfile;
  config: PortalConfig;
  onProfile: (p: PartnerProfile) => void;
  go: (tab: PartnerTab) => void;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const PIPELINE: { status: RequestStatus; icon: IconName }[] = [
  { status: "new", icon: "inbox-arrow-down-outline" },
  { status: "accepted", icon: "package-variant" },
  { status: "progress", icon: "check-circle-outline" },
  { status: "done", icon: "truck-check-outline" }
];

/** Pharmacy / chemist dashboard: today's orders, home delivery, the order pipeline, low-stock alerts and new orders. */
export function PharmacyHomePanel({ profile: p, config, onProfile, go }: Props) {
  const orders = usePartnerOpsStore((s) => s.requests.pharmacy);
  const stock = usePartnerOpsStore((s) => s.stock);
  const adjust = usePartnerOpsStore((s) => s.adjustStock);
  const advance = usePartnerOpsStore((s) => s.advance);
  const [busy, setBusy] = useState(false);

  const by = (st: RequestStatus) => orders.filter((o) => o.status === st);
  const fresh = by("new");
  const toPack = by("accepted");
  const nextToPack = toPack[0];
  const low = stock.filter((i) => i.qty < i.min);
  const delivery = p.homeDeliveryAvailable;

  const toggleDelivery = async () => {
    if (busy) return;
    setBusy(true);
    try {
      onProfile(await partnerService.setHomeDelivery(!delivery, p));
    } catch (e) {
      Alert.alert("Couldn't update", toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon="pill" eyebrow={config.eyebrow} title={p.clinicName || "Your pharmacy"} subtitle={config.tagline} />

      {p.verification !== "Verified" ? (
        <InfoBanner icon="clock-outline">{p.verification === "Rejected" ? "Your verification was rejected. Please contact SwasthSetu support." : "Your credentials are under review. You can set up your stock while you wait."}</InfoBanner>
      ) : null}

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>TODAY'S ORDERS</Text>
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
            <Text style={styles.muted}>{delivery ? "Patients can order medicines for delivery." : "Delivery is off. Patients can only pick up in store."}</Text>
          </View>
        </View>
        <Pressable onPress={toggleDelivery} disabled={busy} accessibilityRole="button" style={[styles.btn, { backgroundColor: delivery ? colors.danger : colors.adminBlue }, busy && { opacity: 0.6 }]}>
          {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>{delivery ? "TURN OFF DELIVERY" : "TURN ON DELIVERY"}</Text>}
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
        <GlassCard>
          <Text style={styles.nextTitle}>{nextToPack.title}</Text>
          <Text style={styles.muted}>{nextToPack.subtitle}</Text>
          <View style={styles.when}>
            <MaterialCommunityIcons name="map-marker-outline" size={15} color={colors.adminBlue} />
            <Text style={styles.whenText}>{nextToPack.meta}</Text>
          </View>
          <Pressable onPress={() => advance("pharmacy", nextToPack.id)} accessibilityRole="button" style={styles.btn2}>
            <MaterialCommunityIcons name="check" size={16} color={colors.white} />
            <Text style={styles.btnText}>{config.requests.action.accepted.toUpperCase()}</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <GlassCard><Text style={styles.emptyText}>No accepted orders are waiting to be packed.</Text></GlassCard>
      )}

      <SectionHeader icon="alert-outline" title="Low stock" right={low.length ? `${low.length} ITEM${low.length === 1 ? "" : "S"}` : undefined} />
      {low.length === 0 ? (
        <InfoBanner>All medicines are above their reorder level.</InfoBanner>
      ) : (
        <GlassCard>
          {low.slice(0, 3).map((i, index) => (
            <View key={i.id} style={[styles.lowRow, index > 0 && styles.lowDivider]}>
              <View style={{ flex: 1 }}>
                <Text style={styles.lowName}>{i.name}</Text>
                <Text style={styles.muted}>{i.qty} left · reorder below {i.min}</Text>
              </View>
              <Pressable onPress={() => adjust(i.id, 10)} accessibilityRole="button" accessibilityLabel={`Add 10 ${i.name}`} style={styles.restock}>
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
      {fresh.length === 0 ? <Text style={styles.empty}>No new orders right now.</Text> : fresh.slice(0, 2).map((o) => <RequestCard key={o.id} item={o} config={config} />)}
      {fresh.length > 0 ? (
        <Pressable onPress={() => go("requests")} accessibilityRole="button" style={styles.seeAll}>
          <Text style={styles.seeAllText}>View all orders</Text>
          <MaterialCommunityIcons name="arrow-right" size={14} color={colors.adminBlue} />
        </Pressable>
      ) : null}

      <Text style={styles.demo}>Orders and stock shown here are sample data until the live orders service is connected.</Text>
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
  btn2: { height: 46, borderRadius: 10, backgroundColor: colors.adminBlue, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14 },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 13, letterSpacing: 1 },
  pipeline: { flexDirection: "row", gap: 8 },
  stage: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.adminLine, padding: 10, alignItems: "center", gap: 3 },
  stageIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.adminTealSoft, alignItems: "center", justifyContent: "center" },
  stageValue: { fontFamily: serif, fontSize: 24, fontWeight: "700", color: colors.adminGold },
  stageLabel: { fontSize: 10.5, fontWeight: "700", color: colors.adminTextSoft, textAlign: "center" },
  nextTitle: { fontFamily: serif, fontSize: 18, fontWeight: "700", color: colors.adminNavy },
  when: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  whenText: { fontSize: 13, fontWeight: "700", color: colors.adminBlue },
  lowRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  lowDivider: { borderTopWidth: 1, borderTopColor: colors.adminLineSoft },
  lowName: { fontSize: 14.5, fontWeight: "800", color: colors.adminNavy },
  restock: { flexDirection: "row", alignItems: "center", gap: 2, paddingHorizontal: 12, height: 34, borderRadius: 9, backgroundColor: colors.adminBlueSoft, borderWidth: 1, borderColor: colors.adminLine },
  restockText: { fontSize: 13, fontWeight: "800", color: colors.adminBlue },
  emptyText: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center" },
  empty: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center", paddingVertical: 10 },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 8 },
  seeAllText: { fontSize: 13, fontWeight: "700", color: colors.adminBlue },
  demo: { fontSize: 11.5, color: colors.adminOutline, textAlign: "center", lineHeight: 16 }
});
