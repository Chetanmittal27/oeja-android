import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { colors } from "@/theme/colors";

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
                    <View style={styles.iconTile}>
                        <Ionicons name={icon} size={15} color={colors.primary} />
                    </View>
                    <Text style={styles.title}>{title}</Text>
                </View>
                <TouchableOpacity onPress={onEdit} style={styles.editBtn} hitSlop={8}>
                    <Ionicons name="pencil" size={12} color={colors.primary} />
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
    card: { backgroundColor: '#fff', borderRadius: 16, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: colors.line },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
    headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    iconTile: { width: 30, height: 30, borderRadius: 9, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
    title: { fontSize: 14, fontWeight: '700', color: colors.text },
    editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryLight, borderRadius: 12, paddingVertical: 5, paddingHorizontal: 10 },
    editText: { fontSize: 12, fontWeight: '700', color: colors.primary },
    row: { marginBottom: 10 },
    label: { fontSize: 10, fontWeight: '700', color: colors.placeholder, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
    value: { fontSize: 13.5, color: colors.text, fontWeight: '500' },
});