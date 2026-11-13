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
    const metCount = RULES.filter((r) => checks[r.key]).length;
    const level = metCount <= 2 ? 0 : metCount <= 4 ? 1 : 2;
    const levelColor = [colors.danger, colors.warning, colors.success][level];
    const levelLabel = ['Weak', 'Almost there', 'Strong'][level];

    return (
        <View style={styles.container}>
            {password.length > 0 && (
                <View style={styles.meterRow}>
                    <View style={styles.meter}>
                        {[0, 1, 2].map((i) => (
                            <View key={i} style={[styles.meterSeg, i <= level && { backgroundColor: levelColor }]} />
                        ))}
                    </View>
                    <Text style={[styles.meterLabel, { color: levelColor }]}>{levelLabel}</Text>
                </View>
            )}
            <View style={styles.list}>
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
        </View>
    );
}

const styles = StyleSheet.create({
    container: { marginTop: 10, backgroundColor: colors.background, borderRadius: 12, padding: 12 },
    meterRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
    meter: { flex: 1, flexDirection: 'row', gap: 4 },
    meterSeg: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line },
    meterLabel: { fontSize: 11, fontWeight: '700' },
    list: { gap: 5 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    text: { fontSize: 11.5, color: colors.placeholder },
    textMet: { color: colors.success, fontWeight: '600' },
});