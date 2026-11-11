import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface CounterProps {
    value: number;
    onChange: (value: number) => void;
    min?: number;
    max?: number;
}

export default function Counter({ value, onChange, min = 0, max = 99 }: CounterProps) {
    return (
        <View style={styles.row}>
            <TouchableOpacity
                style={styles.btn}
                onPress={() => onChange(Math.max(min, value - 1))}
                disabled={value <= min}
            >
                <Ionicons name="remove" size={18} color={value <= min ? colors.trackOff : colors.primary} />
            </TouchableOpacity>
            <Text style={styles.value}>{value}</Text>
            <TouchableOpacity
                style={styles.btn}
                onPress={() => onChange(Math.min(max, value + 1))}
                disabled={value >= max}
            >
                <Ionicons name="add" size={18} color={value >= max ? colors.trackOff : colors.primary} />
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
    btn: {
        width: 36, height: 36, borderRadius: 10, borderWidth: 1.5, borderColor: colors.border,
        backgroundColor: colors.inputBg, justifyContent: 'center', alignItems: 'center',
    },
    value: { fontSize: 18, fontWeight: '700', color: colors.primary },
});