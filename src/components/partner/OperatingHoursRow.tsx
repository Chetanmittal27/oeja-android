import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';

export interface DayHours {
    day: string;
    open: string;
    close: string;
    closed: boolean;
}

interface OperatingHoursRowProps {
    entry: DayHours;
    onChange: (next: DayHours) => void;
}

export default function OperatingHoursRow({ entry, onChange }: OperatingHoursRowProps) {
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
            <View style={styles.timeField}>
                <TextInput
                    style={styles.timeInput}
                    value={entry.open}
                    placeholder="08:00 AM"
                    placeholderTextColor="#aaa"
                    onChangeText={(v) => onChange({ ...entry, open: v })}
                />
            </View>
            <Text style={styles.to}>to</Text>
            <View style={styles.timeField}>
                <TextInput
                    style={styles.timeInput}
                    value={entry.close}
                    placeholder="08:00 PM"
                    placeholderTextColor="#aaa"
                    onChangeText={(v) => onChange({ ...entry, close: v })}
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
    day: { width: 78, fontSize: 12.5, fontWeight: '600', color: '#333' },
    timeField: { flex: 1, borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, backgroundColor: '#FAFBFC' },
    timeInput: { paddingVertical: 9, paddingHorizontal: 10, fontSize: 12.5, color: '#1a1a2e' },
    to: { fontSize: 11, color: '#999' },
    closeLink: { fontSize: 14, color: '#D64545', paddingHorizontal: 4 },
    closedPill: { flex: 1, borderWidth: 1.5, borderColor: '#dde3ea', borderStyle: 'dashed', borderRadius: 10, paddingVertical: 10, alignItems: 'center' },
    closedText: { fontSize: 12, color: '#999', fontWeight: '600' },
});