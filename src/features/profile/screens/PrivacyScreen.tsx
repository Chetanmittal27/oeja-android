import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { Card, DataState, PageHeader, Screen, Toggle } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useConsents, useSetConsent } from "@/features/profile/hooks/profileHooks";

const fmt = (t: number | null) => (t ? new Date(t).toLocaleDateString() : "");

export function PrivacyScreen() {
  const q = useConsents();
  const set = useSetConsent();
  const list = q.data ?? [];

  return (
    <Screen>
      <PageHeader title="Privacy & consents" />
      <DataState loading={q.isLoading} error={q.isError} empty={list.length === 0} emptyMessage="No consents available." onRetry={() => q.refetch()}>
        <Card divided>
          {list.map((c) => {
            const when = c.granted ? fmt(c.consentedAt) : fmt(c.withdrawnAt);
            const meta = [c.version, when ? `${c.granted ? "given" : "withdrawn"} ${when}` : ""].filter(Boolean).join(" · ");
            return (
              <View key={c.purpose} style={styles.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{c.title}</Text>
                  {c.summary ? <Text style={styles.desc}>{c.summary}</Text> : null}
                  {meta ? <Text style={styles.desc}>{meta}</Text> : null}
                </View>
                <Toggle
                  value={c.granted}
                  label={c.title}
                  onChange={(granted) => {
                    if (set.isPending) return;
                    set.mutate({ purpose: c.purpose, granted }, { onError: () => Alert.alert("Privacy", "Could not update this consent. Please try again.") });
                  }}
                />
              </View>
            );
          })}
        </Card>
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 15 },
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  desc: { fontSize: 12.5, lineHeight: 17, color: colors.muted, marginTop: 3 }
});
