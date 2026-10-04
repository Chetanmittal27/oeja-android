import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
                <Ionicons name={icon} size={20} color={active ? '#0047AB' : '#888'} />
            </View>
            <View style={{ flex: 1 }}>
                <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
                <Text style={styles.desc}>{description}</Text>
            </View>
            {active && <Ionicons name="checkmark-circle" size={20} color="#0047AB" />}
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#fff',
        borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: '#e5e8ec', marginBottom: 12,
    },
    cardActive: { borderColor: '#0047AB', backgroundColor: '#EAF1FB' },
    iconCircle: { width: 44, height: 44, borderRadius: 12, backgroundColor: '#F0F2F5', justifyContent: 'center', alignItems: 'center' },
    iconCircleActive: { backgroundColor: '#DCE7F8' },
    label: { fontSize: 15, fontWeight: '700', color: '#1a1a2e', marginBottom: 2 },
    labelActive: { color: '#0047AB' },
    desc: { fontSize: 12.5, color: '#888', lineHeight: 17 },
});