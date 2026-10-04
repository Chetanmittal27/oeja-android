import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

interface PartnerHeaderProps {
    title?: string;
    step?: number;
    totalSteps?: number;
    onBack?: () => void;
}

export default function PartnerHeader({
    title = 'Partner Registration',
    step,
    totalSteps = 4,
    onBack,
}: PartnerHeaderProps) {
    return (
        <View style={styles.wrapper}>
            <View style={styles.row}>
                <TouchableOpacity onPress={onBack ?? (() => router.back())} hitSlop={10} style={styles.backBtn}>
                    <Ionicons name="chevron-back" size={20} color="#0047AB" />
                </TouchableOpacity>
                <Text style={styles.title}>{title}</Text>
                {step != null && (
                    <Text style={styles.step}>
                        Step {step} of {totalSteps}
                    </Text>
                )}
            </View>
            {step != null && (
                <View style={styles.track}>
                    <View style={[styles.fill, { width: `${(step / totalSteps) * 100}%` }]} />
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: { backgroundColor: '#fff', paddingTop: 55, paddingBottom: 12 },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 },
    backBtn: { marginRight: 6 },
    title: { flex: 1, fontSize: 16, fontWeight: '700', color: '#0047AB' },
    step: { fontSize: 12, fontWeight: '600', color: '#888' },
    track: { height: 3, backgroundColor: '#eef0f3', marginTop: 14, marginHorizontal: 16, borderRadius: 2 },
    fill: { height: 3, backgroundColor: '#0047AB', borderRadius: 2 },
});