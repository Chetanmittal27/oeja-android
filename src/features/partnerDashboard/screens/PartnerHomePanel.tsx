import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard, InfoBanner, PageTitle, SectionHeader, portalStyles, serif } from "@/components/portal/PortalUi";
import { hasBeds, hasFleet, hasHomeDelivery, hoursLabel, partnerService, type PartnerProfile, type Verification } from "@/features/partnerDashboard/services/partnerService";
import { usePartnerOpsStore } from "@/features/partnerDashboard/store/partnerOpsStore";
import type { PartnerTab, PortalConfig } from "@/features/partnerDashboard/config/partnerPortal";
import { RequestCard } from "./PartnerRequestsPanel";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

const VERIFY: Record<Verification, { label: string; body: string; bg: string; fg: string }> = {
  Verified: { label: "VERIFIED", body: "Your licence has been verified by the SwasthSetu admin team.", bg: colors.adminTealSoft, fg: colors.adminTeal },
  Pending: { label: "UNDER REVIEW", body: "The admin team is still reviewing your facility credentials.", bg: colors.adminGoldSoft, fg: colors.adminGold },
  Rejected: { label: "REJECTED", body: "Your verification was rejected. Please contact SwasthSetu support.", bg: colors.dangerLight, fg: colors.danger }
};

interface Props {
  profile: PartnerProfile;
  config: PortalConfig;
  onProfile: (p: PartnerProfile) => void;
  go: (tab: PartnerTab) => void;
}

/** Type-specific overview: status, a live-operations card for the type, request counts and the next requests to act on. */
export function PartnerHomePanel({ profile: p, config, onProfile, go }: Props) {
  const items = usePartnerOpsStore((s) => s.requests[config.kind]);
  const stock = usePartnerOpsStore((s) => s.stock);
  const [busy, setBusy] = useState(false);

  const count = (...st: string[]) => items.filter((i) => st.includes(i.status)).length;
  const fresh = items.filter((i) => i.status === "new");
  const v = VERIFY[p.verification];

  const run = async (task: () => Promise<PartnerProfile>) => {
    if (busy) return;
    setBusy(true);
    try {
      onProfile(await task());
    } catch (e) {
      Alert.alert("Couldn't update", toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  const bedRow = (label: string, free: number, total: number) => (
    <View style={{ marginTop: 12 }}>
      <View style={styles.between}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowValue}>{free} / {total} free</Text>
      </View>
      <View style={styles.track}><View style={[styles.fill, { width: `${total > 0 ? Math.min(free / total, 1) * 100 : 0}%` }]} /></View>
    </View>
  );

  const toggleCard = (title: string, on: boolean, onText: string, offText: string, onLabel: string, offLabel: string, task: () => Promise<PartnerProfile>, extra?: string) => (
    <GlassCard>
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: on ? colors.adminTeal : colors.trackOff }]} />
        <View style={{ flex: 1 }}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.muted}>{on ? onText : offText}</Text>
          {extra ? <Text style={styles.muted}>{extra}</Text> : null}
        </View>
      </View>
      <Pressable onPress={() => void run(task)} disabled={busy} accessibilityRole="button" style={[styles.btn, { backgroundColor: on ? colors.danger : colors.adminBlue }, busy && { opacity: 0.6 }]}>
        {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>{on ? offLabel : onLabel}</Text>}
      </Pressable>
    </GlassCard>
  );

  const tile = (icon: IconName, label: string, value: number | string, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}>
      <View style={styles.tileIcon}><MaterialCommunityIcons name={icon} size={18} color={colors.adminTeal} /></View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
    </Pressable>
  );

  const lowStock = stock.filter((i) => i.qty < i.min).length;

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon={config.icon} eyebrow={config.eyebrow} title={p.clinicName || "Your facility"} subtitle={config.tagline} />

      {p.verification === "Verified" ? <InfoBanner>{v.body}</InfoBanner> : (
        <GlassCard>
          <Text style={[styles.pill, { backgroundColor: v.bg, color: v.fg }]}>{v.label}</Text>
          <Text style={styles.muted}>{v.body}</Text>
        </GlassCard>
      )}

      {hasBeds(p.partnerType) ? (
        <GlassCard>
          <View style={styles.between}>
            <Text style={styles.cardTitle}>Bed availability</Text>
            <Pressable onPress={() => go("services")} hitSlop={8} accessibilityRole="button"><Text style={styles.link}>Update</Text></Pressable>
          </View>
          {bedRow("ICU beds", p.beds.availableICUBeds, p.beds.totalICUBeds)}
          {bedRow("General beds", p.beds.availableGeneralBeds, p.beds.totalGeneralBeds)}
        </GlassCard>
      ) : null}

      {hasFleet(p.partnerType) ? toggleCard(
        "Dispatch status", p.ambulance.isAvailable,
        "Your ambulance is available for dispatch.", "Your ambulance is marked unavailable.",
        "Mark Available", "Mark Unavailable",
        () => partnerService.setDispatchAvailable(!p.ambulance.isAvailable, p),
        `Vehicle: ${p.ambulance.vehicleNumber || "Not set"}`
      ) : null}

      {hasHomeDelivery(p.partnerType) ? toggleCard(
        "Home delivery", p.homeDeliveryAvailable,
        "Patients can order medicines for home delivery.", "Home delivery is turned off.",
        "Turn On Delivery", "Turn Off Delivery",
        () => partnerService.setHomeDelivery(!p.homeDeliveryAvailable, p)
      ) : null}

      <View style={styles.tiles}>
        {tile("inbox-arrow-down-outline", "NEW REQUESTS", count("new"), () => go("requests"))}
        {tile("progress-clock", "IN PROGRESS", count("accepted", "progress"), () => go("requests"))}
        {tile("check-circle-outline", "COMPLETED", count("done"), () => go("requests"))}
        {config.kind === "pharmacy"
          ? tile("alert-outline", "LOW STOCK", lowStock, () => go("stock"))
          : tile("clock-outline", "HOURS", hoursLabel(p.operatingHours), () => go("facility"))}
      </View>

      <SectionHeader icon="inbox-arrow-down-outline" title={`New ${config.requests.title}`} right={fresh.length > 2 ? `+${fresh.length - 2} MORE` : undefined} />
      {fresh.length === 0 ? <Text style={styles.empty}>You're all caught up. New requests will appear here.</Text> : fresh.slice(0, 2).map((r) => <RequestCard key={r.id} item={r} config={config} />)}
      {fresh.length > 0 ? (
        <Pressable onPress={() => go("requests")} accessibilityRole="button" style={styles.seeAll}>
          <Text style={styles.seeAllText}>View all {config.requests.title.toLowerCase()}</Text>
          <MaterialCommunityIcons name="arrow-right" size={14} color={colors.adminBlue} />
        </Pressable>
      ) : null}

      <GlassCard>
        <Text style={styles.cardTitle}>Keep your listing current</Text>
        <Text style={styles.muted}>Patients and care teams see your services, hours and contact details.</Text>
        <Pressable onPress={() => go("facility")} accessibilityRole="button" style={[styles.btn, { backgroundColor: colors.adminBlue }]}>
          <Text style={styles.btnText}>UPDATE FACILITY INFO</Text>
        </Pressable>
      </GlassCard>
      <Text style={styles.demo}>Requests and stock shown here are sample data until the live orders service is connected.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  between: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  dot: { width: 12, height: 12, borderRadius: 6 },
  cardTitle: { fontFamily: serif, fontSize: 18, fontWeight: "700", color: colors.adminNavy },
  rowLabel: { fontSize: 13.5, fontWeight: "600", color: colors.adminTextSoft },
  rowValue: { fontSize: 13.5, fontWeight: "800", color: colors.adminNavy },
  muted: { fontSize: 13, color: colors.adminTextSoft, marginTop: 2, lineHeight: 18 },
  link: { fontSize: 13, fontWeight: "800", color: colors.adminBlue },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.adminLineSoft, marginTop: 6, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4, backgroundColor: colors.adminTeal },
  pill: { alignSelf: "flex-start", fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: "hidden", marginBottom: 6 },
  btn: { height: 48, borderRadius: 10, alignItems: "center", justifyContent: "center", marginTop: 14 },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 13, letterSpacing: 1 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  tile: { flexGrow: 1, flexBasis: "45%", backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.adminLine, padding: 14, gap: 4 },
  tileIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.adminTealSoft, alignItems: "center", justifyContent: "center" },
  tileLabel: { fontSize: 10.5, fontWeight: "800", letterSpacing: 1, color: colors.adminOutline, marginTop: 4 },
  tileValue: { fontFamily: serif, fontSize: 28, fontWeight: "700", color: colors.adminGold },
  empty: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center", paddingVertical: 10 },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 4 },
  seeAllText: { fontSize: 13, fontWeight: "700", color: colors.adminBlue },
  demo: { fontSize: 11.5, color: colors.adminOutline, textAlign: "center", lineHeight: 16 }
});
