import { scanAlert, confirmScanAction } from "../services/scanFeedback";
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRoute } from "@react-navigation/native";
import { Card, IconTile, PageHeader, Pill, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { DataState } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { useScanCases, useScanReport } from "@/features/scan/hooks/scanHooks";
import { savePatientDownload } from "@/services/api/savePatientDownload";
import { scanService } from "@/features/scan/services/scanService";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { getErrorMessage } from "@/services/api/apiError";

type Tab = "simple" | "full";

const when = (t: number | null) => (t ? new Date(t).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }) : "");

export function ScanReportScreen() {
  const open = useOpenRoute();
  const route = useRoute<any>();
  const paramId: string | undefined = route.params?.caseId;
  const cases = useScanCases(!paramId);
  // Without an id fall back to the newest signed case.
  const fallback = !paramId ? cases.data?.find((c) => c.stage === "ready")?.id : undefined;
  const id = paramId ?? fallback;
  const q = useScanReport(id);
  const r = q.data;
  const meta = cases.data?.find((c) => c.id === id);
  const [tab, setTab] = useState<Tab>("simple");
  const [downloading, setDownloading] = useState(false);
  const { uid } = usePatientScope();
  const qc = useQueryClient();
  const revoke = useMutation({
    mutationFn: (caseId: string) => scanService.revokeAbha(caseId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient", uid, "scan"] }),
    onError: (error) => scanAlert("Could not revoke ABHA link", getErrorMessage(error)),
  });

  async function openPdf() {
    if (!r || downloading) return;
    setDownloading(true);
    try {
      const name = r.caseNo.replace(/[^a-z0-9-]/gi, "");
      const saved = await savePatientDownload(`/scan/cases/${encodeURIComponent(r.caseId)}/report/download`, `OejaScan-${name}.pdf`, "application/pdf");
      if (saved) scanAlert("Report downloaded", "The signed PDF is ready to view.");
    } catch (error) {
      scanAlert("Could not download the PDF", getErrorMessage(error));
    } finally {
      setDownloading(false);
    }
  }

  const noCase = !paramId && !!cases.data && !fallback;

  return (
    <Screen
      footer={
        r ? (
          <View style={styles.footerRow}>
            <PrimaryButton variant="outline" icon="download-outline" label={downloading ? "Saving…" : "Download PDF"} style={{ flex: 1 }} height={54} onPress={openPdf} />
            <PrimaryButton variant="soft" icon="folder-lock-outline" label={r.vaultRecordId ? "Open Vault record" : "Health Vault"}
              style={{ flex: 1 }} height={54}
              onPress={() => r.vaultRecordId ? open("VaultRecord", { id: r.vaultRecordId, patientId: r.vaultPatientId || undefined }) : open("Vault")} />
          </View>
        ) : undefined
      }
    >
      <PageHeader title="Scan report" subtitle={r ? [meta?.title, meta?.member, r.caseNo].filter(Boolean).join(" · ") : undefined} />

      <DataState
        loading={(!!id && q.isLoading) || (!paramId && cases.isLoading)}
        error={q.isError || (!paramId && cases.isError)}
        onRetry={() => { void q.refetch(); void cases.refetch(); }}
        empty={noCase || !id}
        emptyMessage="No signed report available yet. Your report appears here once the radiologist signs it."
      >
        {r && (
          <>
            <View style={styles.segment}>
              {([["simple", "Simple summary"], ["full", "Full report"]] as [Tab, string][]).map(([key, label]) => {
                const on = tab === key;
                return (
                  <Pressable key={key} onPress={() => setTab(key)} style={[styles.segItem, on && styles.segOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                    <Text style={[styles.segText, on && styles.segTextOn]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <SectionLabel style={{ marginTop: 18 }}>What we found</SectionLabel>
            {tab === "simple" ? (
              <Card style={styles.found}>
                {r.urgent ? <Pill label="Needs attention" bg={colors.dangerLight} color={colors.danger} size={13} /> : null}
                <Text style={styles.foundText}>{r.summary || r.impression}</Text>
                {r.summaryHindi ? <Text style={styles.hindi}>{r.summaryHindi}</Text> : null}
              </Card>
            ) : (
              <Card style={styles.found}>
                {([["Clinical history", r.clinicalHistory], ["Technique", r.technique], ["Findings", r.findings], ["Impression", r.impression], ["Recommendations", r.recommendations]] as [string, string][])
                  .filter(([, v]) => v)
                  .map(([head, text], i) => (
                    <View key={head} style={i > 0 ? { marginTop: 12 } : undefined}>
                      <Text style={styles.fullHead}>{head}</Text>
                      <Text style={styles.fullText}>{text}</Text>
                    </View>
                  ))}
              </Card>
            )}

            <SectionLabel>What to do next</SectionLabel>
            <Card divided>
              <Pressable style={styles.next} onPress={() => open("Care")} accessibilityRole="button">
                <IconTile icon="message-text-outline" bg={colors.primaryLight} fg={colors.primary} size={46} radius={14} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.nextTitle}>AskDoc</Text>
                  <Text style={styles.nextSub}>Discuss your report with a doctor</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.next} onPress={() => open("BookAppointment")} accessibilityRole="button">
                <IconTile icon="stethoscope" bg="#E1F5EA" fg={colors.success} size={46} radius={14} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.nextTitle}>Book an appointment</Text>
                  <Text style={styles.nextSub}>Share the report at your next visit</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
              </Pressable>
              <Pressable style={styles.next} onPress={() => open("BookRekha")} accessibilityRole="button">
                <IconTile icon="account-multiple-outline" bg="#DDF3EF" fg={colors.teal} size={46} radius={14} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.nextTitle}>Book Rekha for the visit</Text>
                  <Text style={styles.nextSub}>A helper to go with you</Text>
                </View>
                <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
              </Pressable>
            </Card>

            {r.reviewer ? (
              <Card style={styles.doctor}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.docName}>{r.reviewer}</Text>
                  <Text style={styles.docSub}>{[r.registration ? `Reg. ${r.registration}` : "", r.signedAt ? `signed ${when(r.signedAt)}` : ""].filter(Boolean).join(" · ")}</Text>
                </View>
                <MaterialCommunityIcons name="shield-check-outline" size={28} color={colors.success} />
              </Card>
            ) : null}

            {!!r.deliveredAt && <Text style={styles.disclaimer}>Delivered {when(r.deliveredAt)}</Text>}
            {!!r.comparison && <Card style={styles.found}>
              <SectionLabel>Centre report comparison</SectionLabel>
              <Text style={styles.fullText}>{r.comparison}</Text>
            </Card>}
            {r.abhaLinked && <Card style={styles.found}>
              <SectionLabel>ABHA association</SectionLabel>
              <Text style={styles.fullText}>OejaScan has a local CareContext for this report. This does not verify external ABDM delivery.</Text>
              <PrimaryButton label="Revoke ABHA association" variant="outline" onPress={revoke.isPending ? undefined : () => confirmScanAction("Revoke ABHA association?", "This removes the report’s existing ABHA association.",
                "Revoke", () => revoke.mutate(r.caseId), true)} />
            </Card>}
            {r.disclaimer ? <Text style={styles.disclaimer}>{r.disclaimer}</Text> : null}
          </>
        )}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footerRow: { flexDirection: "row", gap: 10 },
  segment: { flexDirection: "row", backgroundColor: "#E7ECF5", borderRadius: 14, padding: 4 },
  segItem: { flex: 1, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.surface, shadowColor: "#0F2257", shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontSize: 14.5, fontWeight: "600", color: colors.muted },
  segTextOn: { color: colors.text, fontWeight: "700" },
  found: { padding: 16, gap: 12 },
  foundText: { fontSize: 18, lineHeight: 27, color: colors.text },
  hindi: { fontSize: 14.5, lineHeight: 22, color: colors.slate },
  fullHead: { fontSize: 15, fontWeight: "800", color: colors.text },
  fullText: { fontSize: 14.5, lineHeight: 22, color: colors.slate },
  next: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  nextTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  nextSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  doctor: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, marginTop: 16 },
  docName: { fontSize: 16, fontWeight: "800", color: colors.text },
  docSub: { fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 3 },
  disclaimer: { fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 14 }
});
