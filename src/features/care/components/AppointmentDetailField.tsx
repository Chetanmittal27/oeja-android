import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";

export function AppointmentDetailField({ label, value }: { label: string; value: string }) {
  if (!value) return null;
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", alignItems: "baseline", columnGap: 12, rowGap: 4 },
  label: { color: colors.textMuted, fontSize: 14 },
  value: { color: colors.text, fontSize: 15, fontWeight: "700", flexShrink: 1 },
});
