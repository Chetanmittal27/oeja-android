import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Card, DataState, PageHeader, Pill, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";
import { usePlans } from "@/features/profile/hooks/profileHooks";
import type { PlanInfo } from "@/features/profile/services/profileService";

export const formatBytes = (b: number) => (b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(b % 1024 ** 3 ? 1 : 0)} GB` : `${Math.max(0, Math.round(b / 1024 ** 2))} MB`);

function PlanCard({ p, current }: { p: PlanInfo; current: boolean }) {
  return (
    <Card style={[styles.plan, current && styles.planOn]}>
      <View style={styles.nameRow}>
        <Text style={styles.name}>{p.name}</Text>
        <Text style={styles.price}>
          ₹{p.priceInr}
          {p.billingPeriodDays ? <Text style={styles.per}> / {p.billingPeriodDays} days</Text> : null}
        </Text>
      </View>
      {current ? <Pill label="CURRENT PLAN" bg={colors.successLight} color={colors.success} style={{ alignSelf: "flex-start", marginTop: 8 }} /> : null}
      <View style={{ marginTop: 12, gap: 3 }}>
        {p.features.map((f) => (
          <Text key={f} style={styles.line}>{f}</Text>
        ))}
      </View>
    </Card>
  );
}

export function PlansScreen() {
  const q = usePlans();
  const d = q.data;
  const status = d?.hasPlan && d.current
    ? `${d.current.name} · ${d.status === "grace" ? `grace period, ${d.graceDaysRemaining} days left` : `${d.daysRemaining} days left`}`
    : "No active plan";

  return (
    <Screen>
      <PageHeader title="Oeja plans" />
      <DataState loading={q.isLoading} error={q.isError} empty={!!d && d.plans.length === 0 && !d.hasPlan} emptyMessage="No plans available." onRetry={() => q.refetch()}>
        {d ? (
          <>
            <Card style={styles.status}>
              <Text style={styles.name}>Your plan</Text>
              <Text style={styles.line}>{status}</Text>
              {d.storageLimitBytes > 0 ? <Text style={styles.line}>Vault used {formatBytes(d.usedBytes)} of {formatBytes(d.storageLimitBytes)}</Text> : null}
            </Card>

            {d.plans.length > 0 ? (
              <>
                <SectionLabel>Available plans</SectionLabel>
                <View style={{ gap: 12 }}>
                  {d.plans.map((p) => (
                    <PlanCard key={p.code} p={p} current={d.hasPlan && d.current?.code === p.code} />
                  ))}
                </View>
                <Text style={styles.foot}>Buying or changing a plan is not available in the app yet.</Text>
              </>
            ) : null}
          </>
        ) : null}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { padding: 16, gap: 4 },
  plan: { padding: 16 },
  planOn: { borderWidth: 1.5, borderColor: colors.primary },
  nameRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  name: { fontSize: 18, fontWeight: "800", color: colors.text, flexShrink: 1 },
  price: { fontSize: 17, fontWeight: "800", color: colors.text },
  per: { fontSize: 12.5, fontWeight: "600", color: colors.muted },
  line: { fontSize: 13.5, lineHeight: 19, color: colors.muted },
  foot: { textAlign: "center", fontSize: 12.5, color: colors.muted, marginTop: 18, paddingHorizontal: 10 }
});
