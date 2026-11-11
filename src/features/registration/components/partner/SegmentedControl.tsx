import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from "@/theme/colors";

interface SegmentedControlProps {
    options: string[];
    value: string;
    onChange: (value: string) => void;
}

export default function SegmentedControl({ options, value, onChange }: SegmentedControlProps) {
    return (
        <View style={styles.track}>
            {options.map((opt) => {
                const active = opt === value;
                return (
                    <TouchableOpacity
                        key={opt}
                        style={[styles.segment, active && styles.segmentActive]}
                        onPress={() => onChange(opt)}
                        activeOpacity={0.8}
                    >
                        <Text style={[styles.text, active && styles.textActive]} numberOfLines={2}>
                            {opt}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    track: {
        flexDirection: 'row',
        backgroundColor: colors.primaryLight,
        borderRadius: 12,
        padding: 4,
        gap: 4,
    },
    segment: {
        flex: 1,
        borderRadius: 9,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    segmentActive: {
        backgroundColor: '#fff',
        borderWidth: 1.5,
        borderColor: colors.primary,
        shadowColor: '#000',
        shadowOpacity: 0.08,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
        elevation: 2,
    },
    text: { fontSize: 13, fontWeight: '600', color: colors.slate, textAlign: 'center' },
    textActive: { color: colors.primary, fontWeight: '700' },
});