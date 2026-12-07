import { StyleSheet, Text } from "react-native";
import { Card, PageHeader, Screen } from "@/components/ui";
import { colors } from "@/theme/colors";

export function PatientAiAnalysisScreen() {
  return (
    <Screen>
      <PageHeader title="AI Analysis" />
      <Card style={styles.card}>
        <Text style={styles.title}>AI Analysis is currently unavailable</Text>
        <Text style={styles.detail}>The service needs to identify which results come from the live AI provider.</Text>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 8 },
  title: { color: colors.text, fontSize: 16, fontWeight: "800" },
  detail: { color: colors.textMuted, fontSize: 14 },
});
