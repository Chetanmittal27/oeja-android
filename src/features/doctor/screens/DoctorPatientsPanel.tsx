import React, { useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { doctorService } from "@/features/doctor/services/doctorService";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage, adminStyles } from "@/features/admin/components/AdminUi";
import { colors } from "@/theme/colors";

export function DoctorPatientsPanel() {
  const { data, error, loading, refreshing, refresh, retry } = useLoad(doctorService.patients);
  const [q, setQ] = useState("");

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
  if (error || !data) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load your patients" body={error ?? undefined} actionLabel="Try again" onAction={retry} />;

  const term = q.trim().toLowerCase();
  const shown = term ? data.filter((p) => p.name.toLowerCase().includes(term) || p.email.toLowerCase().includes(term)) : data;

  return (
    <ScrollView contentContainerStyle={adminStyles.scroll} keyboardShouldPersistTaps="handled" refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <TextInput value={q} onChangeText={setQ} placeholder="Search by name or email" placeholderTextColor={colors.placeholder} style={styles.search} autoCapitalize="none" accessibilityLabel="Search patients" />
      {shown.length === 0 ? <StateMessage icon="account-search-outline" title="No patients found" body="Your patient directory is empty or no one matches your search." /> : shown.map((p) => (
        <View key={p.id} style={adminStyles.card}>
          <Text style={styles.name}>{p.name}</Text>
          <Text style={styles.id}>PID-{p.id.slice(-6).toUpperCase()}</Text>
          <Text style={styles.line}>{p.email || "No email"}</Text>
          <Text style={styles.line}>{p.phone || "Not available"}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  search: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, paddingHorizontal: 14, fontSize: 15, color: colors.text },
  name: { fontSize: 16, fontWeight: "800", color: colors.text },
  id: { fontSize: 11.5, fontWeight: "700", color: colors.muted, marginTop: 2, marginBottom: 8 },
  line: { fontSize: 14, color: colors.textMuted, marginTop: 2 }
});
