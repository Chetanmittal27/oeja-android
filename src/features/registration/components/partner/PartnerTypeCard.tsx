import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface PartnerTypeCardProps {
    label: string;
    description: string;
    icon: keyof typeof Ionicons.glyphMap;
    active: boolean;
    onPress: () => void;
}

export default function PartnerTypeCard({ label, description, icon, active, onPress }: PartnerTypeCardProps) {
    return (
        <TouchableOpacity style={[styles.card, active && styles.cardActive]} onPress={onPress} activeOpacity={0.85}>
            <View style={[styles.iconCircle, active && styles.iconCircleActive]}>
                <Ionicons name={icon} size={20} color={active ? colors.primary : colors.muted} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
                <Text style={styles.desc}>{description}</Text>
            </View>
            <Ionicons name={active ? 'checkmark-circle' : 'ellipse-outline'} size={22} color={active ? colors.primary : colors.trackOff} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff',
        borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: colors.border, marginBottom: 12,
    },
    cardActive: { borderColor: colors.primary, backgroundColor: colors.surfaceMuted, shadowColor: colors.primary, shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
    iconCircle: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.line, justifyContent: 'center', alignItems: 'center' },
    iconCircleActive: { backgroundColor: colors.primaryLight },
    label: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 2 },
    labelActive: { color: colors.primary },
    desc: { fontSize: 12.5, color: colors.muted, lineHeight: 17 },
});