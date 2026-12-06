import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { GlassCard, InfoBanner, PageTitle, SectionHeader, portalStyles, serif } from "@/components/portal/PortalUi";
import { hoursLabel, type PartnerProfile } from "@/features/partnerDashboard/services/partnerService";
import { usePartnerOpsStore } from "@/features/partnerDashboard/store/partnerOpsStore";
import type { PartnerTab, PortalConfig, RequestStatus } from "@/features/partnerDashboard/config/partnerPortal";
import { RequestCard } from "./PartnerRequestsPanel";
import { colors } from "@/theme/colors";

interface Props {
  profile: PartnerProfile;
  config: PortalConfig;
  go: (tab: PartnerTab) => void;
}

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];
const PIPELINE: { status: RequestStatus; icon: IconName }[] = [
  { status: "new", icon: "inbox-arrow-down-outline" },
  { status: "accepted", icon: "calendar-check-outline" },
  { status: "progress", icon: "test-tube" },
  { status: "done", icon: "file-check-outline" }
];

/** Diagnostic lab dashboard: today's workload, the booking-to-report pipeline, the next sample to collect, tests offered and new bookings. */
export function LabHomePanel({ profile: p, config, go }: Props) {
  const bookings = usePartnerOpsStore((s) => s.requests.lab);
  const advance = usePartnerOpsStore((s) => s.advance);

  const by = (st: RequestStatus) => bookings.filter((b) => b.status === st);
  const awaitingSample = by("accepted").length;
  const reportsDue = by("progress").length;
  const nextSample = by("accepted")[0];
  const fresh = by("new");

  return (
    <ScrollView contentContainerStyle={portalStyles.scroll}>
      <PageTitle icon="flask-outline" eyebrow={config.eyebrow} title={p.clinicName || "Your laboratory"} subtitle={config.tagline} />

      {p.verification !== "Verified" ? (
        <InfoBanner icon="clock-outline">{p.verification === "Rejected" ? "Your verification was rejected. Please contact SwasthSetu support." : "Your credentials are under review. You can set up your tests while you wait."}</InfoBanner>
      ) : null}

      <View style={styles.hero}>
        <Text style={styles.heroLabel}>TODAY'S WORKLOAD</Text>
        <View style={styles.heroRow}>
          <View style={styles.heroCell}>
            <Text style={styles.heroValue}>{awaitingSample}</Text>
            <Text style={styles.heroCaption}>Samples to collect</Text>
          </View>
          <View style={styles.heroDivider} />
          <View style={styles.heroCell}>
            <Text style={styles.heroValue}>{reportsDue}</Text>
            <Text style={styles.heroCaption}>Reports to upload</Text>
          </View>
        </View>
        <Text style={styles.heroHours}>Open: {hoursLabel(p.operatingHours)}</Text>
      </View>

      <SectionHeader icon="timeline-check-outline" title="Booking pipeline" />
      <View style={styles.pipeline}>
        {PIPELINE.map(({ status, icon }) => (
          <Pressable key={status} onPress={() => go("requests")} accessibilityRole="button" accessibilityLabel={`${config.requests.status[status]}: ${by(status).length}`} style={({ pressed }) => [styles.stage, pressed && { opacity: 0.85 }]}>
            <View style={styles.stageIcon}><MaterialCommunityIcons name={icon} size={18} color={colors.adminTeal} /></View>
            <Text style={styles.stageValue}>{by(status).length}</Text>
            <Text style={styles.stageLabel} numberOfLines={2}>{config.requests.status[status]}</Text>
          </Pressable>
        ))}
      </View>

      <SectionHeader icon="test-tube" title="Next sample collection" />
      {nextSample ? (
        <GlassCard>
          <Text style={styles.nextTitle}>{nextSample.title}</Text>
          <Text style={styles.muted}>{nextSample.subtitle}</Text>
          <View style={styles.when}>
            <MaterialCommunityIcons name="clock-outline" size={15} color={colors.adminBlue} />
            <Text style={styles.whenText}>{nextSample.meta}</Text>
          </View>
          <Pressable onPress={() => advance("lab", nextSample.id)} accessibilityRole="button" style={styles.btn}>
            <MaterialCommunityIcons name="check" size={16} color={colors.white} />
            <Text style={styles.btnText}>{config.requests.action.accepted.toUpperCase()}</Text>
          </Pressable>
        </GlassCard>
      ) : (
        <GlassCard><Text style={styles.emptyText}>No confirmed bookings are waiting for a sample.</Text></GlassCard>
      )}

      <SectionHeader icon="format-list-checks" title="Tests offered" />
      <GlassCard>
        {p.facilities.length === 0 ? <Text style={styles.emptyText}>You haven't listed any tests yet.</Text> : (
          <View style={styles.chips}>{p.facilities.map((f) => <Text key={f} style={styles.chip}>{f}</Text>)}</View>
        )}
        <Pressable onPress={() => go("services")} accessibilityRole="button" style={[styles.btn, styles.btnSoft]}>
          <Text style={[styles.btnText, { color: colors.adminBlue }]}>MANAGE TESTS</Text>
        </Pressable>
      </GlassCard>

      <SectionHeader icon="inbox-arrow-down-outline" title="New bookings" right={fresh.length > 2 ? `+${fresh.length - 2} MORE` : undefined} />
      {fresh.length === 0 ? <Text style={styles.empty}>No new bookings right now.</Text> : fresh.slice(0, 2).map((b) => <RequestCard key={b.id} item={b} config={config} />)}
      {fresh.length > 0 ? (
        <Pressable onPress={() => go("requests")} accessibilityRole="button" style={styles.seeAll}>
          <Text style={styles.seeAllText}>View all test bookings</Text>
          <MaterialCommunityIcons name="arrow-right" size={14} color={colors.adminBlue} />
        </Pressable>
      ) : null}

      <Text style={styles.demo}>Bookings shown here are sample data until the live bookings service is connected.</Text>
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
  pipeline: { flexDirection: "row", gap: 8 },
  stage: { flex: 1, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: colors.adminLine, padding: 10, alignItems: "center", gap: 3 },
  stageIcon: { width: 30, height: 30, borderRadius: 8, backgroundColor: colors.adminTealSoft, alignItems: "center", justifyContent: "center" },
  stageValue: { fontFamily: serif, fontSize: 24, fontWeight: "700", color: colors.adminGold },
  stageLabel: { fontSize: 10.5, fontWeight: "700", color: colors.adminTextSoft, textAlign: "center" },
  nextTitle: { fontFamily: serif, fontSize: 18, fontWeight: "700", color: colors.adminNavy },
  muted: { fontSize: 13, color: colors.adminTextSoft, marginTop: 2, lineHeight: 18 },
  when: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  whenText: { fontSize: 13, fontWeight: "700", color: colors.adminBlue },
  btn: { height: 46, borderRadius: 10, backgroundColor: colors.adminBlue, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, marginTop: 14 },
  btnSoft: { backgroundColor: colors.adminBlueSoft },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 13, letterSpacing: 1 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { fontSize: 12, fontWeight: "700", color: colors.adminPillText, backgroundColor: colors.adminPill, borderWidth: 1, borderColor: colors.adminPillLine, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, overflow: "hidden" },
  emptyText: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center" },
  empty: { fontSize: 13.5, color: colors.adminTextSoft, textAlign: "center", paddingVertical: 10 },
  seeAll: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 4 },
  seeAllText: { fontSize: 13, fontWeight: "700", color: colors.adminBlue },
  demo: { fontSize: 11.5, color: colors.adminOutline, textAlign: "center", lineHeight: 16 }
});
