import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from '@/features/registration/navigation/regRouter';
import { colors } from "@/theme/colors";

interface FormFooterProps {
    /** Defaults to going back one screen. */
    onBack?: () => void;
    onNext: () => void;
    nextLabel?: string;
    /** Icon on the main button. Use "checkmark-circle-outline" on the final submit step. */
    nextIcon?: keyof typeof Ionicons.glyphMap;
    showBack?: boolean;
    /** Disables the Next button while a request is running. */
    busy?: boolean;
}

export default function FormFooter({ onBack, onNext, nextLabel = 'Next step', nextIcon = 'arrow-forward', showBack = false, busy = false }: FormFooterProps) {
    const insets = useSafeAreaInsets();
    return (
        <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) + 8 }]}>
            <View style={styles.buttonRow}>
                {showBack && (
                    <TouchableOpacity style={styles.backButton} onPress={onBack ?? (() => router.back())} activeOpacity={0.7} disabled={busy}>
                        <Ionicons name="arrow-back" size={16} color={colors.slate} />
                        <Text style={styles.backButtonText}>Back</Text>
                    </TouchableOpacity>
                )}
                <TouchableOpacity style={[styles.nextButtonFlex, busy && { opacity: 0.6 }]} onPress={onNext} disabled={busy} testID="form-submit" activeOpacity={0.85}>
                    <Text style={styles.nextButtonText}>{busy ? 'Please wait…' : nextLabel}</Text>
                    {!busy && <Ionicons name={nextIcon} size={18} color="#fff" />}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    footer: {
        borderTopWidth: 1,
        borderTopColor: colors.line,
        backgroundColor: '#fff',
        paddingHorizontal: 16,
        paddingTop: 12,
        shadowColor: '#1B2B55',
        shadowOpacity: 0.07,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: -3 },
        elevation: 8,
    },
    buttonRow: { flexDirection: 'row', gap: 12 },
    backButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        borderWidth: 1.5,
        borderColor: colors.border,
        borderRadius: 14,
        paddingVertical: 15,
        paddingHorizontal: 20,
        backgroundColor: '#fff',
    },
    backButtonText: { fontSize: 14, fontWeight: '600', color: colors.slate },
    nextButtonFlex: {
        flex: 1,
        flexDirection: 'row',
        backgroundColor: colors.primary,
        paddingVertical: 15,
        borderRadius: 14,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        shadowColor: colors.primary,
        shadowOpacity: 0.3,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    nextButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});