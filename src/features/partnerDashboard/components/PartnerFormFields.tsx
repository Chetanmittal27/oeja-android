import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { colors } from "@/theme/colors";

export function PartnerInput({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput style={[styles.input, props.multiline && styles.multiline]} accessibilityLabel={label} {...props} />
    </View>
  );
}

export function PartnerButton({ label, onPress, disabled, secondary }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
      style={[styles.button, secondary && styles.secondary, disabled && styles.disabled]}>
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: 5 },
  label: { fontSize: 13, fontWeight: "700", color: colors.text },
  input: { minHeight: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.line,
    paddingHorizontal: 12, color: colors.text, backgroundColor: colors.inputBg },
  multiline: { minHeight: 72, paddingTop: 10, textAlignVertical: "top" },
  button: { minHeight: 44, paddingHorizontal: 12, justifyContent: "center", alignItems: "center",
    borderRadius: 10, backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.surfaceMuted },
  buttonText: { color: colors.white, fontSize: 14, fontWeight: "800" },
  secondaryText: { color: colors.primaryDark },
  disabled: { opacity: 0.5 },
});
