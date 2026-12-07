import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { STEP_TITLES } from "@/features/rekha/validation/rekhaValidation";
import { ui } from "@/theme/ui";

/** "Step 3 of 5 · Where & when" with a segmented progress bar. */
export function StepIndicator({ step }: { step: number }) {
  return (
    <View accessible accessibilityLabel={`Step ${step + 1} of ${STEP_TITLES.length}, ${STEP_TITLES[step]}`} style={s.wrap}>
      <View style={s.bar}>
        {STEP_TITLES.map((title, i) => <View key={title} style={[s.seg, i <= step && s.segOn]} />)}
      </View>
      <Text style={s.text}>
        Step {step + 1} of {STEP_TITLES.length}
        <Text style={s.title}>{`  ·  ${STEP_TITLES[step]}`}</Text>
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 8, marginTop: 4 },
  bar: { flexDirection: "row", gap: 6 },
  seg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: ui.grey },
  segOn: { backgroundColor: ui.primary },
  text: { fontSize: 15, color: ui.textSoft, fontWeight: "600" },
  title: { color: ui.text, fontWeight: "800" }
});
