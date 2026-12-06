import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from "@/theme/colors";

export interface DayHours {
    day: string;
    open: string;
    close: string;
    closed: boolean;
}

interface OperatingHoursRowProps {
    entry: DayHours;
    onChange: (next: DayHours) => void;
    error?: boolean;
}

/** Keeps only what a "08:00 AM" time can contain. */
const cleanTime = (v: string) => v.replace(/[^0-9:apmAPM ]/g, '').toUpperCase();

export default function OperatingHoursRow({ entry, onChange, error }: OperatingHoursRowProps) {
    if (entry.closed) {
        return (
            <View style={styles.row}>
                <Text style={styles.day}>{entry.day}</Text>
                <TouchableOpacity
                    style={styles.closedPill}
                    onPress={() => onChange({ ...entry, closed: false, open: entry.open || '08:00 AM', close: entry.close || '08:00 PM' })}
                >
                    <Text style={styles.closedText}>Closed (Add Hours)</Text>
                </TouchableOpacity>
            </View>
        );
    }

    return (
        <View style={styles.row}>
            <Text style={styles.day}>{entry.day}</Text>
            <View style={[styles.timeField, error && styles.timeFieldError]}>
                <TextInput
                    style={styles.timeInput}
                    value={entry.open}
                    placeholder="08:00 AM"
                    placeholderTextColor={colors.placeholder}
                    onChangeText={(v) => onChange({ ...entry, open: cleanTime(v) })}
                    maxLength={8}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    keyboardType="numbers-and-punctuation"
                    accessibilityLabel={`${entry.day} opening time`}
                />
            </View>
            <Text style={styles.to}>to</Text>
            <View style={[styles.timeField, error && styles.timeFieldError]}>
                <TextInput
                    style={styles.timeInput}
                    value={entry.close}
                    placeholder="08:00 PM"
                    placeholderTextColor={colors.placeholder}
                    onChangeText={(v) => onChange({ ...entry, close: cleanTime(v) })}
                    maxLength={8}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    keyboardType="numbers-and-punctuation"
                    accessibilityLabel={`${entry.day} closing time`}
                />
            </View>
            <TouchableOpacity onPress={() => onChange({ ...entry, closed: true })} hitSlop={8}>
                <Text style={styles.closeLink}>✕</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 },
    day: { width: 78, fontSize: 12.5, fontWeight: '600', color: colors.slate },
    timeField: { flex: 1, borderWidth: 1, borderColor: colors.border, borderRadius: 10, backgroundColor: colors.inputBg },
    timeFieldError: { borderColor: colors.danger, backgroundColor: colors.dangerLight },
    timeInput: { paddingVertical: 9, paddingHorizontal: 10, fontSize: 12.5, color: colors.text },
    to: { fontSize: 11, color: colors.placeholder },
    closeLink: { fontSize: 14, color: colors.danger, paddingHorizontal: 4 },
    closedPill: { flex: 1, borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
    closedText: { fontSize: 12, color: colors.placeholder, fontWeight: '600' },
});