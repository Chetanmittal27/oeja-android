import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { router } from '@/features/registration/navigation/regRouter';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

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
                    <Ionicons name="chevron-back" size={20} color={colors.primary} />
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
    title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.primary },
    step: { fontSize: 12, fontWeight: '600', color: colors.muted },
    track: { height: 3, backgroundColor: colors.line, marginTop: 14, marginHorizontal: 16, borderRadius: 2 },
    fill: { height: 3, backgroundColor: colors.primary, borderRadius: 2 },
});