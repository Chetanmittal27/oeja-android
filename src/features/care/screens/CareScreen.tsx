import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Avatar, Card, DataState, PageHeader, Pill, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { useOnlineDoctors } from "@/features/care/hooks/careHooks";

const initials = (name: string) => name.replace(/^dr\.?\s+/i, "").split(/\s+/).map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();

export function CareScreen() {
  const open = useOpenRoute();
  const q = useOnlineDoctors();
  const doctors = q.data ?? [];

  return (
    <Screen footer={<PrimaryButton variant="green" icon="message-text-outline" label="Ask the health assistant" height={54} onPress={() => open("Symptoms")} />}>
      <PageHeader title="OejaCare" subtitle="Doctors available now" />

      <LinearGradient colors={["#22A062", "#168650"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTag}>DOCTORS ONLINE</Text>
          <Text style={styles.heroTitle}>{q.isLoading ? "Checking availability" : doctors.length > 0 ? `${doctors.length} online now` : "No doctors online"}</Text>
          <Text style={styles.heroSub}>Live calls and chat with doctors are not available in the app yet.</Text>
        </View>
        <View style={styles.heroIcon}>
          <MaterialCommunityIcons name="stethoscope" size={34} color="#fff" />
        </View>
      </LinearGradient>

      <SectionLabel>Doctors online</SectionLabel>
      <DataState loading={q.isLoading} error={q.isError} empty={doctors.length === 0} emptyMessage="No doctors are available at the moment." onRetry={() => q.refetch()}>
        <Card divided>
          {doctors.map((d) => (
            <View key={d.id} style={styles.doc}>
              <Avatar letter={initials(d.name)} bg="#E1F5EA" fg={colors.success} size={50} />
              <View style={{ flex: 1 }}>
                <Text style={styles.docName}>{d.name}</Text>
                <Text style={styles.docSub} numberOfLines={1}>
                  {[d.specialization, d.experienceYears ? `${d.experienceYears} yrs` : "", d.rating ? `★ ${d.rating.toFixed(1)}` : "", d.fee ? `₹${d.fee}` : ""].filter(Boolean).join(" · ")}
                </Text>
              </View>
              <Pill label="● Online" bg={colors.successLight} color={colors.success} size={12.5} />
            </View>
          ))}
        </Card>
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "center", borderRadius: 20, padding: 18, gap: 12 },
  heroTag: { fontSize: 12, fontWeight: "800", letterSpacing: 0.3, color: "rgba(255,255,255,0.9)" },
  heroTitle: { fontSize: 24, lineHeight: 29, fontWeight: "800", color: "#fff", marginTop: 6 },
  heroSub: { fontSize: 12.5, color: "rgba(255,255,255,0.9)", marginTop: 8 },
  heroIcon: { width: 66, height: 66, borderRadius: 20, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" },
  doc: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 13 },
  docName: { fontSize: 16, fontWeight: "800", color: colors.text },
  docSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 }
});
