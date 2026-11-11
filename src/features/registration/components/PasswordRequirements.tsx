import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getPasswordChecks, PASSWORD_MIN_LENGTH } from '@/features/registration/utils/registrationValidation';
import { colors } from "@/theme/colors";

interface PasswordRequirementsProps {
  password: string;
}

const RULES: { key: keyof ReturnType<typeof getPasswordChecks>; label: string }[] = [
  { key: 'minLength', label: `At least ${PASSWORD_MIN_LENGTH} characters` },
  { key: 'uppercase', label: '1 uppercase letter (A-Z)' },
  { key: 'lowercase', label: '1 lowercase letter (a-z)' },
  { key: 'number', label: '1 number (0-9)' },
  { key: 'special', label: '1 special character (!@#$%...)' },
];

export default function PasswordRequirements({ password }: PasswordRequirementsProps) {
  const checks = getPasswordChecks(password);

  return (
    <View style={styles.container}>
      {RULES.map((rule) => {
        const met = checks[rule.key];
        return (
          <View key={rule.key} style={styles.row}>
            <Ionicons
              name={met ? 'checkmark-circle' : 'ellipse-outline'}
              size={13}
              color={met ? colors.success : colors.placeholder}
            />
            <Text style={[styles.text, met && styles.textMet]}>{rule.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 8, marginBottom: 2, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  text: { fontSize: 11, color: colors.placeholder },
  textMet: { color: colors.success, fontWeight: '600' },
});