import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface TimePreferenceRowProps {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    active: boolean;
    onPress: () => void;
    emphasis?: boolean;
}

export default function TimePreferenceRow({ icon, label, active, onPress, emphasis }: TimePreferenceRowProps) {
    return (
        <TouchableOpacity style={[styles.row, active && styles.rowActive]} onPress={onPress} activeOpacity={0.8}>
            <Ionicons name={icon} size={18} color={active ? colors.primary : emphasis ? colors.danger : colors.slate} />
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
            {active && <Ionicons name="checkmark-circle" size={18} color={colors.primary} style={styles.check} />}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: colors.border,
        borderRadius: 12, paddingVertical: 13, paddingHorizontal: 14, backgroundColor: colors.inputBg, marginTop: 10,
    },
    rowActive: { borderColor: colors.primary, backgroundColor: colors.surfaceMuted },
    label: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.slate },
    labelActive: { color: colors.primary },
    check: { marginLeft: 4 },
});