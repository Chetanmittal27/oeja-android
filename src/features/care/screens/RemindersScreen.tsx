import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Card, DataState, IconTile, PageHeader, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { usePrescriptions } from "@/features/care/hooks/careHooks";

const fmt = (t: number | null) => (t ? new Date(t).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "");

/** Medicines come from the patient's prescriptions. The backend has no reminders store, so this is a read-only list. */
export function RemindersScreen() {
  const open = useOpenRoute();
  const q = usePrescriptions();
  const list = (q.data ?? []).filter((p) => p.medicines.length > 0);
  const now = Date.now();
  const followUps = (q.data ?? []).filter((p) => p.followUpAt !== null && p.followUpAt >= now - 24 * 3600_000).sort((a, b) => (a.followUpAt ?? 0) - (b.followUpAt ?? 0));

  return (
    <Screen>
      <PageHeader title="Medicines" subtitle="From your prescriptions" />

      <DataState loading={q.isLoading} error={q.isError} empty={list.length === 0} emptyMessage="No medicines available. Prescriptions from your doctors will appear here." onRetry={() => q.refetch()}>
        {list.map((p) => (
          <View key={p.id}>
            <SectionLabel>{[p.doctorName, fmt(p.createdAt)].filter(Boolean).join(" · ") || "Prescription"}</SectionLabel>
            <Card divided>
              {p.medicines.map((m, i) => (
                <View key={`${m.name}-${i}`} style={styles.dose}>
                  <IconTile icon="pill" bg={colors.pinkLight} fg={colors.pink} size={46} radius={14} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.drug}>{m.name}{m.dosage ? ` ${m.dosage}` : ""}</Text>
                    <Text style={styles.detail}>{[m.frequency, m.duration, m.instructions].filter(Boolean).join(" · ")}</Text>
                  </View>
                </View>
              ))}
            </Card>
          </View>
        ))}

        {followUps.length > 0 ? (
          <>
            <SectionLabel>Follow-ups</SectionLabel>
            <Card divided>
              {followUps.map((p) => (
                <View key={p.id} style={styles.dose}>
                  <IconTile icon="calendar-month-outline" bg="#DDF3EF" fg={colors.teal} size={46} radius={14} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.drug}>{p.doctorName ? `Follow-up with ${p.doctorName}` : "Follow-up"}</Text>
                    <Text style={styles.detail}>{fmt(p.followUpAt)}</Text>
                  </View>
                  <Pressable onPress={() => open("BookRekha")} style={styles.book} accessibilityRole="button">
                    <Text style={styles.bookText}>Book</Text>
                  </Pressable>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  dose: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 13 },
  drug: { fontSize: 16, fontWeight: "800", color: colors.text },
  detail: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  book: { backgroundColor: "#E7EFFC", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  bookText: { color: colors.primary, fontSize: 14, fontWeight: "800" }
});
