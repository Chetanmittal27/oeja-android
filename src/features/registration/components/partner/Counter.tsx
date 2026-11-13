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
    row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.border, borderRadius: 14, padding: 6 },
    btn: {
        width: 38, height: 38, borderRadius: 10, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center',
    },
    value: { fontSize: 20, fontWeight: '700', color: colors.text },
});