import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface ChipGroupProps {
    options: string[];
    selected: string[];
    onToggle: (value: string) => void;
    /** Show a plus / checkmark icon next to each chip (used on the Hospital services picker). */
    showIcon?: boolean;
}

export default function ChipGroup({ options, selected, onToggle, showIcon = false }: ChipGroupProps) {
    return (
        <View style={styles.wrap}>
            {options.map((opt) => {
                const active = selected.includes(opt);
                return (
                    <TouchableOpacity
                        key={opt}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => onToggle(opt)}
                        activeOpacity={0.75}
                    >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
                        {showIcon && (
                            <Ionicons
                                name={active ? 'checkmark' : 'add'}
                                size={14}
                                color={active ? '#fff' : colors.primary}
                                style={styles.chipIcon}
                            />
                        )}
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: {
        flexDirection: 'row', alignItems: 'center',
        borderWidth: 1.5, borderColor: colors.border, borderRadius: 20, paddingVertical: 9,
        paddingHorizontal: 14, backgroundColor: colors.inputBg,
    },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
    chipText: { fontSize: 13, fontWeight: '600', color: colors.slate },
    chipTextActive: { color: '#fff' },
    chipIcon: { marginLeft: 6 },
});