import { StyleSheet, Text } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState, PageHeader, Screen, SectionLabel } from "@/components/ui";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { api } from "@/services/api/apiClient";
import { colors } from "@/theme/colors";

type Trend = { key: string; name: string; unit?: string; points: { date: string; value: number; flag?: string }[] };
interface EmergencyCard {
  patientName: string;
  bloodGroup: string;
  allergies: string[];
  medicalHistory?: string;
  emergencyContact?: { name?: string; relationship?: string; phone?: string };
  activeMedications: { name: string; dosage?: string; frequency?: string }[];
  flaggedLabValues: { name: string; value: string; unit?: string; flag: string }[];
}

export function VaultInsightsScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "VaultInsights">>();
  const { enabled, uid } = usePatientScope();
  const patientId = params?.patientId;
  const search = patientId ? { patientId } : undefined;
  const trends = useQuery({
    queryKey: ["patient", uid, "vault", "trends", patientId],
    queryFn: () => api.get<{ trends: Trend[] }>("/vault/lab-trends", { params: search }), enabled,
  });
  const emergency = useQuery({
    queryKey: ["patient", uid, "vault", "emergency-summary", patientId],
    queryFn: () => api.get<{ card: EmergencyCard }>("/vault/emergency-card", { params: search }), enabled,
  });
  const card = emergency.data?.card;
  return (
    <Screen>
      <PageHeader title="Lab trends and emergency summary" />
      <SectionLabel>Emergency summary</SectionLabel>
      <DataState loading={emergency.isLoading} error={emergency.isError} empty={!card} emptyMessage="No emergency summary available." onRetry={() => emergency.refetch()}>
        {card && <Card style={styles.card}>
          <Text style={styles.title}>{card.patientName}</Text>
          {card.bloodGroup ? <Text style={styles.text}>Blood group {card.bloodGroup}</Text> : null}
          {card.allergies.length ? <Text style={styles.text}>Allergies {card.allergies.join(", ")}</Text> : null}
          {card.medicalHistory ? <Text style={styles.text}>{card.medicalHistory}</Text> : null}
          {card.emergencyContact && <Text style={styles.text}>Emergency contact {[card.emergencyContact.name, card.emergencyContact.relationship, card.emergencyContact.phone].filter(Boolean).join(" · ")}</Text>}
          {card.activeMedications.length > 0 && <Text style={styles.title}>Recent prescribed medicines</Text>}
          {card.activeMedications.map((medication, index) => <Text key={index} style={styles.text}>{[medication.name, medication.dosage, medication.frequency].filter(Boolean).join(" · ")}</Text>)}
          {card.flaggedLabValues.length > 0 && <Text style={styles.title}>Flagged lab results</Text>}
          {card.flaggedLabValues.map((value, index) => <Text key={index} style={styles.text}>{[value.name, value.value, value.unit, value.flag].filter(Boolean).join(" ")}</Text>)}
        </Card>}
      </DataState>
      <SectionLabel>Lab trends</SectionLabel>
      <DataState loading={trends.isLoading} error={trends.isError} empty={!trends.data?.trends.length} emptyMessage="No extracted lab readings." onRetry={() => trends.refetch()}>
        {trends.data?.trends.map((trend) => {
          const latest = trend.points.at(-1);
          return <Card key={trend.key} style={styles.card}>
            <Text style={styles.title}>{trend.name}</Text>
            {latest ? <Text style={styles.text}>{latest.value} {trend.unit} · {new Date(latest.date).toLocaleDateString("en-IN")}{latest.flag ? ` · ${latest.flag}` : ""}</Text> : null}
            <Text style={styles.text}>{trend.points.length} recorded readings</Text>
          </Card>;
        })}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, marginBottom: 10, gap: 6 }, title: { color: colors.text, fontSize: 16, fontWeight: "800" },
  text: { color: colors.textMuted, fontSize: 14 },
});
