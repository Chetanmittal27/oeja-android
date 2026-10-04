import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';

interface InfoCardProps {
    title: string;
    icon: keyof typeof Ionicons.glyphMap;
    onEdit: () => void;
    children: ReactNode;
}

export default function InfoCard({ title, icon, onEdit, children }: InfoCardProps) {
    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <View style={styles.headerLeft}>
                    <Ionicons name={icon} size={16} color="#0047AB" />
                    <Text style={styles.title}>{title}</Text>
                </View>
                <TouchableOpacity onPress={onEdit} style={styles.editBtn} hitSlop={8}>
                    <Ionicons name="pencil" size={12} color="#0047AB" />
                    <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>
            </View>
            {children}
        </View>
    );
}

export function InfoRow({ label, value }: { label: string; value: string }) {
    return (
        <View style={styles.row}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value || '—'}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: '#eef0f3' },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    title: { fontSize: 14, fontWeight: '700', color: '#1a1a2e' },
    editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    editText: { fontSize: 12, fontWeight: '700', color: '#0047AB' },
    row: { marginBottom: 10 },
    label: { fontSize: 10, fontWeight: '700', color: '#999', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
    value: { fontSize: 13.5, color: '#1a1a2e', fontWeight: '500' },
});