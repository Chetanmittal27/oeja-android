import React from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Card, DataState, IconTile, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useAbdmStatus, useRespondAccess, useRevokeAccess, useVaultAccess } from "@/features/vault/hooks/vaultHooks";
import type { VaultAccessItem } from "@/features/vault/types/vaultTypes";

const fmt = (t: number | null) => (t === null ? "" : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }));
const scopeText = (a: VaultAccessItem) => (a.scope.length ? a.scope.join(", ") : "Selected records");

export function AbhaScreen() {
  const abha = useAbdmStatus();
  const access = useVaultAccess();
  const respond = useRespondAccess();
  const revoke = useRevokeAccess();

  const requests = access.data?.requests ?? [];
  const active = (access.data?.grants ?? []).filter((g) => g.status === "active");
  const a = abha.data;

  const answer = (id: string, decision: "approve" | "deny") =>
    respond.mutate({ id, decision }, { onError: () => Alert.alert("Could not update", "We could not save your answer. Please try again.") });

  return (
    <Screen>
      <PageHeader title="ABHA" subtitle="Ayushman Bharat Health Account" />

      <DataState loading={abha.isLoading} error={abha.isError} onRetry={() => abha.refetch()}>
        {a && a.linked ? (
          <LinearGradient colors={["#C85A1B", "#E98A3C"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardLabel}>ABHA ADDRESS</Text>
                <Text style={styles.address}>{a.address || "Not set"}</Text>
              </View>
              <MaterialCommunityIcons name="card-account-details-outline" size={34} color="#fff" />
            </View>
            <Text style={[styles.cardLabel, { marginTop: 14 }]}>ABHA NUMBER</Text>
            <Text style={styles.number}>{a.number || "Not set"}</Text>
            <View style={styles.chips}>
              <View style={styles.chip}><Text style={styles.chipText}>Verified{a.verifiedAt ? ` ${fmt(a.verifiedAt)}` : ""}</Text></View>
              <View style={styles.chip}><Text style={styles.chipText}>{a.shareConsented ? "Sharing allowed" : "Sharing off"}</Text></View>
            </View>
          </LinearGradient>
        ) : (
          <Card style={{ padding: 18 }}>
            <Text style={styles.rowTitle}>No ABHA linked</Text>
            <Text style={styles.rowSub}>No ABHA account is linked to your Oeja profile yet.</Text>
          </Card>
        )}
      </DataState>

      <View style={styles.reqHead}>
        <SectionLabel style={{ marginTop: 0, marginBottom: 0 }}>Requests waiting for you</SectionLabel>
        {requests.length > 0 ? <View style={styles.count}><Text style={styles.countText}>{requests.length}</Text></View> : null}
      </View>
      <DataState loading={access.isLoading} error={access.isError} onRetry={() => access.refetch()} empty={requests.length === 0} emptyMessage="No access requests right now.">
        {requests.map((r) => (
          <Card key={r.id} style={{ padding: 14, marginBottom: 10 }}>
            <View style={styles.reqTop}>
              <IconTile icon="stethoscope" bg={colors.purpleLight} fg={colors.purple} size={46} radius={14} />
              <View style={{ flex: 1 }}>
                <Text style={styles.reqTitle}>{r.doctorName}</Text>
                <Text style={styles.reqSub}>{r.detail ? `${r.detail} · wants to view` : "wants to view your records"}</Text>
              </View>
            </View>
            <View style={styles.scope}>
              <Text style={styles.scopeLine}>Records: <Text style={styles.bold}>{scopeText(r)}</Text></Text>
              {r.requestedDays > 0 ? <Text style={styles.scopeLine}>Access for up to <Text style={styles.bold}>{r.requestedDays} day{r.requestedDays === 1 ? "" : "s"}</Text></Text> : null}
              {r.reason ? <Text style={styles.scopeLine}>Reason: {r.reason}</Text> : null}
            </View>
            <View style={styles.reqBtns}>
              <PrimaryButton variant="outline" label="Deny" style={{ flex: 1 }} onPress={() => answer(r.id, "deny")} />
              <PrimaryButton variant="green" label="Allow" style={{ flex: 1 }} onPress={() => answer(r.id, "approve")} />
            </View>
          </Card>
        ))}
      </DataState>

      <SectionLabel>Active permissions</SectionLabel>
      <DataState loading={access.isLoading} error={access.isError} onRetry={() => access.refetch()} empty={active.length === 0} emptyMessage="No doctors currently have access.">
        <Card divided>
          {active.map((g) => (
            <View key={g.id} style={styles.row}>
              <IconTile icon="stethoscope" bg="#E1F5EA" fg={colors.success} size={46} radius={14} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>{g.doctorName}</Text>
                <Text style={styles.rowSub}>{scopeText(g)}{g.expiresAt ? ` · ends ${fmt(g.expiresAt)}` : ""}</Text>
              </View>
              <Pressable
                onPress={() =>
                  Alert.alert("Revoke access", `${g.doctorName} will no longer see your records.`, [
                    { text: "Cancel", style: "cancel" },
                    { text: "Revoke", style: "destructive", onPress: () => revoke.mutate(g.id, { onError: () => Alert.alert("Could not revoke", "Please try again.") }) }
                  ])
                }
                accessibilityRole="button"
              >
                <Text style={styles.revoke}>Revoke</Text>
              </Pressable>
            </View>
          ))}
        </Card>
      </DataState>

      <Text style={styles.foot}>Oeja keeps your records. ABHA only links them so other hospitals can see them with your OK.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 18 },
  cardTop: { flexDirection: "row", alignItems: "flex-start" },
  cardLabel: { fontSize: 12.5, fontWeight: "700", letterSpacing: 0.3, color: "rgba(255,255,255,0.85)" },
  address: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 4 },
  number: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 4, letterSpacing: 0.5 },
  chips: { flexDirection: "row", gap: 8, marginTop: 14 },
  chip: { backgroundColor: "rgba(255,255,255,0.22)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  reqHead: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 20, marginBottom: 10 },
  count: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#FFF0C9", alignItems: "center", justifyContent: "center" },
  countText: { fontSize: 13, fontWeight: "800", color: "#B87A00" },
  reqTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  reqTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  reqSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  scope: { backgroundColor: "#F2F6FD", borderRadius: 14, padding: 14, marginTop: 14, gap: 6 },
  scopeLine: { fontSize: 15, color: colors.text },
  bold: { fontWeight: "800" },
  reqBtns: { flexDirection: "row", gap: 10, marginTop: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  rowTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  rowSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  revoke: { fontSize: 15, fontWeight: "800", color: colors.danger },
  foot: { textAlign: "center", fontSize: 12.5, lineHeight: 19, color: colors.muted, marginTop: 18, paddingHorizontal: 8 }
});
