import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useQuery } from "@tanstack/react-query";
import { Card, DataState, IconTile, Pill } from "@/components/ui";
import { useAuthStore } from "@/features/auth/store/authStore";
import { api } from "@/services/api/apiClient";
import { colors } from "@/theme/colors";

const TEAL_SOFT = "#DDF3EF";

/**
 * Partner API, verified in the web backend (routes/partner.routes.js, role Partner only):
 *   GET /partner/profile   { clinicName, partnerType, address{city}, verificationStatus, ... }
 *   GET /partner/stats     { activeStaff, serviceRequests, verificationStatus }
 * Checked at runtime and reduced to what the screen shows. Never log the responses.
 */
type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const count = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

const partnerService = {
  async profile() {
    const d = obj(await api.get<unknown>("/partner/profile"));
    const name = str(d.clinicName);
    if (!name) throw new Error("Unexpected response");
    return { name, partnerType: str(d.partnerType), city: str(obj(d.address).city) };
  },
  async stats() {
    const d = obj(await api.get<unknown>("/partner/stats"));
    return { activeStaff: count(d.activeStaff), serviceRequests: count(d.serviceRequests), verificationStatus: str(d.verificationStatus) };
  }
};

export function PartnerScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const enabled = !!user && user.role === "partner" && !user.isDemoUser;
  const uid = user?.id ?? "none";
  const profile = useQuery({ queryKey: ["partner", uid, "profile"], queryFn: partnerService.profile, enabled, staleTime: 5 * 60_000 });
  const stats = useQuery({ queryKey: ["partner", uid, "stats"], queryFn: partnerService.stats, enabled, refetchInterval: 30_000, staleTime: 10_000 });

  const p = profile.data;
  const st = stats.data;
  const failed = enabled && (profile.isError || stats.isError);

  return (
    <View style={styles.flex}>
      <StatusBar style="light" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
        <LinearGradient colors={["#0B5C63", "#0F8A8B"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { paddingTop: insets.top + 18 }]}>
          <View style={styles.heroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>{p?.partnerType ? `${p.partnerType.toUpperCase()} PARTNER` : "PARTNER"}</Text>
              <Text style={styles.hi}>{p?.name ? `Hi ${p.name}` : "Welcome"}</Text>
            </View>
            {!!st?.verificationStatus && <Pill label={st.verificationStatus} bg="rgba(255,255,255,0.18)" color="#fff" />}
          </View>
          <View style={styles.stats}>
            {[
              ["Staff", st ? String(st.activeStaff) : "—"],
              ["Requests", st ? String(st.serviceRequests) : "—"]
            ].map(([k, v]) => (
              <View key={k} style={styles.stat}>
                <Text style={styles.statLabel}>{k}</Text>
                <Text style={styles.statValue}>{v}</Text>
              </View>
            ))}
          </View>
        </LinearGradient>

        <View style={styles.body}>
          <Text style={styles.label}>Now</Text>
          <Card style={styles.now}>
            <DataState
              loading={enabled && (profile.isLoading || stats.isLoading)}
              error={failed}
              empty={!failed && (!enabled || !p)}
              emptyMessage="No partner records available for this account."
              onRetry={() => { void profile.refetch(); void stats.refetch(); }}
            >
              <Text style={styles.patient}>{p?.name}</Text>
              <Text style={styles.patientSub}>{[p?.partnerType, p?.city].filter(Boolean).join(" · ")}</Text>
              <View style={styles.next}>
                <IconTile icon="clock-outline" bg={TEAL_SOFT} fg={colors.teal} size={46} radius={14} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.nextTitle}>{st && st.serviceRequests > 0 ? `${st.serviceRequests} service request${st.serviceRequests > 1 ? "s" : ""}` : "No service requests"}</Text>
                  <Text style={styles.nextSub}>Live Rekha visits and jobs are not available to partner accounts here.</Text>
                </View>
              </View>
            </DataState>
          </Card>

          <View style={styles.warn}>
            <MaterialCommunityIcons name="shield-outline" size={22} color={colors.warning} />
            <Text style={styles.warnText}>You can't see patient reports. Never give medical advice.</Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.background },
  hero: { borderBottomLeftRadius: 28, borderBottomRightRadius: 28, paddingHorizontal: 16, paddingBottom: 18 },
  heroTop: { flexDirection: "row", alignItems: "center" },
  eyebrow: { fontSize: 12.5, fontWeight: "700", letterSpacing: 0.4, color: "rgba(255,255,255,0.8)" },
  hi: { fontSize: 25, fontWeight: "800", color: "#fff", marginTop: 3 },
  duty: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "rgba(255,255,255,0.18)", borderRadius: 999, paddingLeft: 16, paddingRight: 10, paddingVertical: 8 },
  dutyText: { fontSize: 14, fontWeight: "700", color: "#fff" },
  stats: { flexDirection: "row", gap: 9, marginTop: 20 },
  stat: { flex: 1, backgroundColor: "rgba(255,255,255,0.17)", borderRadius: 16, padding: 14 },
  statLabel: { fontSize: 12.5, color: "rgba(255,255,255,0.8)" },
  statValue: { fontSize: 23, fontWeight: "800", color: "#fff", marginTop: 4 },
  body: { paddingHorizontal: 16, paddingTop: 22 },
  label: { fontSize: 15, fontWeight: "700", color: colors.slate, marginBottom: 10 },
  now: { padding: 16 },
  nowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  patient: { fontSize: 17, fontWeight: "800", color: colors.text },
  patientSub: { fontSize: 13, color: colors.muted, marginTop: 5 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  action: { width: "48.6%", height: 42, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 },
  actionText: { fontSize: 15, fontWeight: "800" },
  next: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14 },
  nextTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  nextSub: { fontSize: 13, color: colors.muted, marginTop: 3 },
  warn: { flexDirection: "row", gap: 12, alignItems: "flex-start", backgroundColor: colors.amberBg, borderRadius: 16, padding: 16, marginTop: 20 },
  warnText: { flex: 1, fontSize: 14, lineHeight: 21, color: colors.amberText }
});
