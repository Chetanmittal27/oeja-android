import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

const DAYS = [
    { key: 'Sunday', label: 'S' },
    { key: 'Monday', label: 'M' },
    { key: 'Tuesday', label: 'T' },
    { key: 'Wednesday', label: 'W' },
    { key: 'Thursday', label: 'T' },
    { key: 'Friday', label: 'F' },
    { key: 'Saturday', label: 'S' },
];

interface WeekDaySelectorProps {
    selected: string[];
    onToggle: (day: string) => void;
}

export default function WeekDaySelector({ selected, onToggle }: WeekDaySelectorProps) {
    return (
        <View style={styles.row}>
            {DAYS.map((d) => {
                const active = selected.includes(d.key);
                return (
                    <TouchableOpacity
                        key={d.key}
                        style={[styles.box, active && styles.boxActive]}
                        onPress={() => onToggle(d.key)}
                        activeOpacity={0.75}
                        accessibilityLabel={d.key}
                    >
                        {active ? (
                            <Ionicons name="checkmark" size={16} color="#fff" />
                        ) : (
                            <Text style={styles.letter}>{d.label}</Text>
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
    box: {
        flex: 1, aspectRatio: 1, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border,
        backgroundColor: colors.inputBg, justifyContent: 'center', alignItems: 'center',
    },
    boxActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    letter: { fontSize: 13, fontWeight: '700', color: colors.slate },
});