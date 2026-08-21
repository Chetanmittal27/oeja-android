import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
            <Ionicons name={icon} size={18} color={active ? '#0047AB' : emphasis ? '#D64545' : '#666'} />
            <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
            {active && <Ionicons name="checkmark-circle" size={18} color="#0047AB" style={styles.check} />}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    row: {
        flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: '#e5e8ec',
        borderRadius: 12, paddingVertical: 13, paddingHorizontal: 14, backgroundColor: '#FAFBFC', marginTop: 10,
    },
    rowActive: { borderColor: '#0047AB', backgroundColor: '#EAF1FB' },
    label: { flex: 1, fontSize: 14, fontWeight: '600', color: '#333' },
    labelActive: { color: '#0047AB' },
    check: { marginLeft: 4 },
});