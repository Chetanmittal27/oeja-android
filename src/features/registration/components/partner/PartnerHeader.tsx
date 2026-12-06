import { View, Text, StyleSheet } from 'react-native';
import { BackButton } from '@/components/ui/BackButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from '@/features/registration/navigation/regRouter';
import { colors } from "@/theme/colors";

interface PartnerHeaderProps {
    title?: string;
    step?: number;
    totalSteps?: number;
    onBack?: () => void;
}

/**
 * The one header used by every registration screen (account, doctor, volunteer, partner).
 * With `step` it shows a "Step x of y" pill and a segmented progress bar.
 */
export default function PartnerHeader({
    title = 'Partner Registration',
    step,
    totalSteps = 4,
    onBack,
}: PartnerHeaderProps) {
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.wrapper, { paddingTop: Math.max(insets.top, 24) + 8 }]}>
            <View style={styles.row}>
                <BackButton onPress={onBack ?? (() => router.back())} />
                <Text style={styles.title} numberOfLines={1}>{title}</Text>
                {step != null && (
                    <View style={styles.stepPill}>
                        <Text style={styles.stepText}>Step {step} of {totalSteps}</Text>
                    </View>
                )}
            </View>
            {step != null && (
                <View style={styles.track}>
                    {Array.from({ length: totalSteps }).map((_, i) => (
                        <View key={i} style={[styles.segment, i < step && styles.segmentDone]} />
                    ))}
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    wrapper: {
        backgroundColor: '#fff', paddingBottom: 14,
        borderBottomWidth: 1, borderBottomColor: colors.line,
        shadowColor: '#1B2B55', shadowOpacity: 0.05, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 3,
    },
    row: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
    title: { flex: 1, fontSize: 17, fontWeight: '700', color: colors.navy },
    stepPill: { backgroundColor: colors.primaryLight, borderRadius: 12, paddingVertical: 4, paddingHorizontal: 10 },
    stepText: { fontSize: 11.5, fontWeight: '700', color: colors.primary },
    track: { flexDirection: 'row', gap: 6, marginTop: 14, marginHorizontal: 16 },
    segment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: colors.line },
    segmentDone: { backgroundColor: colors.primary },
});