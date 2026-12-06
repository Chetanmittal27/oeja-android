import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard, InfoBanner, PageTitle, SectionHeader, portalStyles, serif } from "@/components/portal/PortalUi";
import { hoursLabel, partnerService, type PartnerProfile } from "@/features/partnerDashboard/services/partnerService";
import { usePartnerOpsStore } from "@/features/partnerDashboard/store/partnerOpsStore";
import type { PartnerTab, PortalConfig } from "@/features/partnerDashboard/config/partnerPortal";
import { RequestCard } from "./PartnerRequestsPanel";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

interface Props {
  profile: PartnerProfile;
  config: PortalConfig;
  onProfile: (p: PartnerProfile) => void;
  go: (tab: PartnerTab) => void;
}

const STEPS = ["Accepted", "En route", "Completed"] as const;

/** Ambulance dispatch dashboard: availability, the trip in progress, today's numbers, the vehicle and incoming requests. */
export function AmbulanceHomePanel({ profile: p, config, onProfile, go }: Props) {
  const trips = usePartnerOpsStore((s) => s.requests.ambulance);
  const advance = usePartnerOpsStore((s) => s.advance);
  const [busy, setBusy] = useState(false);

  const available = p.ambulance.isAvailable;
  const active = trips.find((t) => t.status === "progress") ?? trips.find((t) => t.status === "accepted");
  const incoming = trips.filter((t) => t.status === "new");
  const done = trips.filter((t) => t.status === "done").length;
  const stepIndex = active ? (active.status === "accepted" ? 0 : 1) : -1;

  const toggle = async () => {
    if (busy) return;
    if (available && active) {
      return Alert.alert("Trip in progress", "Finish your current trip before marking the ambulance unavailable.");
    }
    setBusy(true);
    try {
      onProfile(await partnerService.setDispatchAvailable(!available, p));
    } catch (e) {
      Alert.alert("Couldn't update", toApiError(e).message);
    } finally {
      setBusy(false);
    }
  };

  const stat = (icon: React.ComponentProps<typeof MaterialCommunityIcons>["name"], label: string, value: number, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.tile, pressed && { opacity: 0.85 }]}>
      <View style={styles.tileIcon}><MaterialCommunityIcons name={icon} size={18} color={colors.adminTeal} /></View>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </Pressable>
  );

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon="ambulance" eyebrow={config.eyebrow} title={p.clinicName || "Your ambulance service"} subtitle={config.tagline} />

      {p.verification !== "Verified" ? (
        <InfoBanner icon="clock-outline">{p.verification === "Rejected" ? "Your verification was rejected. Please contact SwasthSetu support." : "Your credentials are under review. You can prepare your fleet while you wait."}</InfoBanner>
      ) : null}

      <View style={[styles.hero, { backgroundColor: available ? colors.adminNavy : colors.adminInk }]}>
        <View style={styles.heroTop}>
          <View style={[styles.heroDot, { backgroundColor: available ? "#4ADE80" : colors.adminOutline }]} />
          <Text style={styles.heroLabel}>DISPATCH STATUS</Text>
        </View>
        <Text style={styles.heroTitle}>{available ? "Available for dispatch" : "Off duty"}</Text>
        <Text style={styles.heroSub}>{available ? "Patients and hospitals can send you trip requests now." : "You won't receive new trip requests until you go available."}</Text>
        <Pressable onPress={toggle} disabled={busy} accessibilityRole="button" style={[styles.heroBtn, busy && { opacity: 0.6 }]}>
          {busy ? <ActivityIndicator color={colors.adminNavy} /> : (
            <>
              <MaterialCommunityIcons name={available ? "pause-circle-outline" : "play-circle-outline"} size={18} color={colors.adminNavy} />
              <Text style={styles.heroBtnText}>{available ? "GO OFF DUTY" : "GO AVAILABLE"}</Text>
            </>
          )}
        </Pressable>
      </View>

      <SectionHeader icon="map-marker-path" title="Current trip" />
      {active ? (
        <GlassCard>
          <View style={styles.steps}>
            {STEPS.map((s, i) => {
              const on = i <= stepIndex;
              return (
                <View key={s} style={styles.step}>
                  <View style={[styles.stepDot, on && styles.stepDotOn]}>
                    {on ? <MaterialCommunityIcons name="check" size={12} color={colors.white} /> : null}
                  </View>
                  <Text style={[styles.stepText, on && styles.stepTextOn]}>{s}</Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.tripTitle}>{active.title}</Text>
          <Text style={styles.muted}>{active.subtitle}</Text>
          <Text style={styles.muted}>{active.meta}</Text>
          <Pressable onPress={() => advance("ambulance", active.id)} accessibilityRole="button" style={styles.btn}>
            <Text style={styles.btnText}>{(active.status === "accepted" ? config.requests.action.accepted : config.requests.action.progress).toUpperCase()}</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <GlassCard><Text style={styles.emptyText}>No active trip. Accept a request below to start one.</Text></GlassCard>
      )}

      <View style={styles.tiles}>
        {stat("inbox-arrow-down-outline", "NEW REQUESTS", incoming.length, () => go("requests"))}
        {stat("check-circle-outline", "TRIPS COMPLETED", done, () => go("requests"))}
      </View>

      <SectionHeader icon="ambulance" title="Your vehicle" right={undefined} />
      <GlassCard>
        <View style={styles.vehicleRow}>
          <View style={styles.vehicleIcon}><MaterialCommunityIcons name="ambulance" size={24} color={colors.adminBlue} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.plate}>{p.ambulance.vehicleNumber || "Vehicle number not set"}</Text>
            <Text style={styles.muted}>Hours: {hoursLabel(p.operatingHours)}</Text>
          </View>
          <Pressable onPress={() => go("services")} hitSlop={8} accessibilityRole="button"><Text style={styles.link}>Manage</Text></Pressable>
        </View>
        {p.facilities.length > 0 ? (
          <View style={styles.chips}>
            {p.facilities.map((f) => <Text key={f} style={styles.chip}>{f}</Text>)}
          </View>
        ) : null}
      </GlassCard>

      <SectionHeader icon="inbox-arrow-down-outline" title="Incoming requests" right={incoming.length > 2 ? `+${incoming.length - 2} MORE` : undefined} />
      {incoming.length === 0 ? <Text style={styles.empty}>No new requests right now.</Text> : incoming.slice(0, 2).map((r) => <RequestCard key={r.id} item={r} config={config} />)}
      {incoming.length > 0 ? (
        <Pressable onPress={() => go("requests")} accessibilityRole="button" style={styles.seeAll}>
          <Text style={styles.seeAllText}>View all trip requests</Text>
          <MaterialCommunityIcons name="arrow-right" size={14} color={colors.adminBlue} />
        </Pressable>
      ) : null}

      <Text style={styles.demo}>Trips shown here are sample data until the live dispatch service is connected.</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 18, padding: 18 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 8 },
  heroDot: { width: 10, height: 10, borderRadius: 5 },
  heroLabel: { fontSize: 10.5, fontWeight: "800", letterSpacing: 1.4, color: colors.adminPillLine },
  heroTitle: { fontFamily: serif, fontSize: 26, fontWeight: "700", color: colors.white, marginTop: 8 },
  heroSub: { fontSize: 13, lineHeight: 18, color: colors.adminPillLine, marginTop: 4 },
  heroBtn: { height: 46, borderRadius: 10, backgroundColor: colors.white, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 16 },
  heroBtnText: { fontSize: 13, fontWeight: "800", letterSpacing: 1, color: colors.adminNavy },
  steps: { flexDirection: "row", justifyContent: "space-between", marginBottom: 14 },
  step: { flex: 1, alignItems: "center", gap: 6 },
  stepDot: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.adminLineSoft, alignItems: "center", justifyContent: "center" },
  stepDotOn: { backgroundColor: colors.adminTeal },
  stepText: { fontSize: 11, fontWeight: "600", color: colors.adminOutline },
  stepTextOn: { color: colors.adminNavy, fontWeight: "800" },
  tripTitle: { fontFamily: serif, fontSize: 19, fontWeight: "700", color: colors.adminNavy },
  muted: { fontSize: 13, color: colors.adminTextSoft, marginTop: 2, lineHeight: 18 },
  btn: { height: 48, borderRadius: 10, backgroundColor: colors.adminBlue, alignItems: "center", justifyContent: "center", marginTop: 14 },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 13, letterSpacing: 1 },
  tiles: { flexDirection: "row", gap: 12 },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.adminLine, padding: 14, gap: 4 },
  tileIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.adminTealSoft, alignItems: "center", justifyContent: "center" },
  tileLabel: { fontSize: 10.5, fontWeight: "800", letterSpacing: 1, color: colors.adminOutline, marginTop: 4 },
  tileValue: { fontFamily: serif, fontSize: 28, fontWeight: "700", color: colors.adminGold },
  vehicleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  vehicleIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.adminBlueSoft, alignItems: "center", justifyContent: "center" },
  plate: { fontSize: 17, fontWeight: "800", letterSpacing: 0.5, color: colors.adminNavy },
  link: { fontSize: 13, fontWeight: "800", color: colors.adminBlue },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  chip: { fontSize: 12, fontWeight: "700", color: colors.adminPillText, backgroundColor: colors.adminPill, borderWidth: 1, borderColor: colors.adminPillLine, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
  emptyText: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center" },
  empty: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center", paddingVertical: 10 },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 4 },
  seeAllText: { fontSize: 13, fontWeight: "700", color: colors.adminBlue },
  demo: { fontSize: 11.5, color: colors.adminOutline, textAlign: "center", lineHeight: 16 }
});
