import { StyleSheet, Text, View } from "react-native";
import { colors } from "@/theme/colors";

export function AskDocProgress({ steps, current, inverse }: { steps: string[]; current: number; inverse?: boolean }) {
  return (
    <View accessible accessibilityLabel={`Step ${current + 1} of ${steps.length}. ${steps[current]}`} style={[styles.progress, inverse && styles.inverseProgress]}>
      {steps.map((step, index) => (
        <View key={step} style={styles.step}>
          <View style={[styles.line, inverse && styles.inverseLine, index < current && styles.complete, index === current && styles.active]} />
          <Text style={[styles.label, inverse && styles.inverseLabel, index === current && styles.currentLabel, inverse && index === current && styles.inverseCurrent]}>{step}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  progress: { flexDirection: "row", gap: 8, marginBottom: 16 },
  step: { flex: 1, gap: 5 },
  line: { height: 4, borderRadius: 3, backgroundColor: colors.border },
  complete: { backgroundColor: colors.teal },
  active: { backgroundColor: colors.blue },
  label: { color: colors.textMuted, fontSize: 12 },
  inverseLabel: { color: colors.primaryLight },
  inverseCurrent: { color: colors.white },
  inverseProgress: { marginBottom: 0 },
  inverseLine: { backgroundColor: colors.slate },
  currentLabel: { color: colors.primaryDark, fontWeight: "800" },
});
