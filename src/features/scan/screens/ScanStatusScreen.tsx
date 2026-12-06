import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Card, Chevron, ListRow, Timeline, type Step } from "@/components/kit/Parts";
import { TopBar } from "@/components/kit/ScreenFrame";
import { TabBarView } from "@/components/kit/TabBar";
import { DataState } from "@/components/ui";
import { useScanCase, useScanCases } from "@/features/scan/hooks/scanHooks";
import { ui } from "@/theme/ui";

function Ring({ pct }: { pct: number }) {
  // Simple ring made from a bordered circle plus an arc cap; avoids adding react-native-svg.
  return (
    <View style={styles.ring}>
      <View style={[styles.ringArc, { transform: [{ rotate: `${(pct / 100) * 360 - 135}deg` }] }]} />
      <Text style={styles.ringText}>{pct}%</Text>
    </View>
  );
}

const when = (t: number | null) => (t ? new Date(t).toLocaleString([], { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

export function ScanStatusScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const paramId: string | undefined = route.params?.caseId;
  // Without an id (e.g. opened from a link) fall back to the newest case still in progress.
  const cases = useScanCases();
  const fallback = !paramId ? cases.data?.find((c) => c.stage === "in_progress")?.id : undefined;
  const id = paramId ?? fallback;
  const q = useScanCase(id);
  const c = q.data;
  const noCase = !paramId && !!cases.data && !fallback;

  const steps: Step[] = (c?.steps ?? []).map((s) => ({ title: s.title, sub: s.sub, state: s.state, ...(s.state === "active" ? { activeIcon: "eye-outline" as const } : null) }));

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ui.bg }} edges={["top", "left", "right"]}>
      <TopBar title={c ? `Case ${c.caseNo}` : "Case status"} subtitle={c ? `${c.title} · ${c.member}` : undefined} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <DataState
          loading={(!!id && q.isLoading) || (!paramId && cases.isLoading)}
          error={q.isError || (!paramId && cases.isError)}
          onRetry={() => { void q.refetch(); void cases.refetch(); }}
          empty={noCase || !id}
          emptyMessage="No scan case to show. Start one from OejaScan."
        >
          {c && (
            <>
              <LinearGradient colors={["#2A5CB8", "#3C78D0"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.eta}>
                <Ring pct={c.progress} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.etaLabel}>{c.stage === "ready" ? "REPORT READY" : c.stage === "closed" ? "CASE CLOSED" : c.dueAt ? "EXPECTED BY" : "STATUS"}</Text>
                  <Text style={styles.etaTime}>{c.stage === "in_progress" && c.dueAt ? when(c.dueAt) : c.label}</Text>
                  <Text style={styles.etaNote}>{c.stage === "in_progress" ? "This updates by itself. No need to wait here." : c.note || "Open your cases to view the report."}</Text>
                </View>
              </LinearGradient>

              {c.note && c.stage === "in_progress" ? <Text style={styles.note}>{c.note}</Text> : null}

              <Card style={{ marginTop: 14, padding: 16, paddingBottom: 2 }}>
                <Timeline steps={steps} />
              </Card>

              <Card style={{ marginTop: 14 }}>
                {c.stage === "ready" && <ListRow first icon="file-document-outline" tone="green" title="View your report" sub="Signed by the radiologist" onPress={() => navigation.navigate("ScanReport", { caseId: c.id })} trailing={<Chevron />} />}
                <ListRow first={c.stage !== "ready"} icon="stethoscope" tone="green" title="Talk to a doctor about the report" sub="Describe your symptoms to a doctor" onPress={() => navigation.navigate("Symptoms")} trailing={<Chevron />} />
              </Card>
            </>
          )}
        </DataState>
      </ScrollView>
      <TabBarView active="ScanHome" onPress={(name) => (name === "Rekha" ? navigation.navigate("BookRekha") : navigation.navigate("MainTabs", { screen: name }))} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  eta: { borderRadius: 20, padding: 18, flexDirection: "row", alignItems: "center", gap: 16 },
  ring: { width: 64, height: 64, borderRadius: 32, borderWidth: 5, borderColor: "rgba(255,255,255,0.28)", alignItems: "center", justifyContent: "center" },
  ringArc: { position: "absolute", width: 64, height: 64, borderRadius: 32, marginLeft: -5, marginTop: -5, borderWidth: 5, borderColor: "transparent", borderTopColor: "#fff", borderLeftColor: "#fff", borderRightColor: "#fff" },
  ringText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  etaLabel: { color: "#CFE0FB", fontSize: 13, fontWeight: "800", letterSpacing: 0.4 },
  etaTime: { color: "#fff", fontSize: 24, fontWeight: "800", letterSpacing: -0.4, marginTop: 1 },
  etaNote: { color: "#E1ECFC", fontSize: 14, marginTop: 4 },
  note: { fontSize: 14, color: ui.textSoft, lineHeight: 20, marginTop: 12 }
});
