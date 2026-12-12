import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { pickRegistrationDocument } from '@/features/registration/utils/documentPicker';
import { showValidationFeedback } from '@/services/alerts/appAlert';
import { colors } from "@/theme/colors";
import type { PickedDocument } from '@/features/registration/types';

interface UploadCardProps {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    value: string | null;
    error?: boolean;
    onPicked: (fileName: string, file: PickedDocument) => void;
    onError: (message: string) => void;
}

export default function UploadCard({ icon, title, subtitle, value, error, onPicked, onError }: UploadCardProps) {
    const pick = async () => {
        const result = await pickRegistrationDocument();
        if (result.status === 'picked') onPicked(result.file.name, result.file);
        else if (result.status === 'error') {
            onError(result.message);
            showValidationFeedback([result.message], 'Could not add the file');
        }
    };

    return (
        <View style={[styles.card, !!value && styles.cardFilled, error && styles.cardError]}>
            <View style={[styles.iconCircle, value && styles.iconCircleFilled]}>
                <Ionicons name={value ? 'checkmark-circle' : icon} size={20} color={value ? colors.success : colors.primary} />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle}>{subtitle}</Text>
            <TouchableOpacity style={[styles.dropZone, !!value && styles.dropZoneFilled]} onPress={pick} accessibilityRole="button" accessibilityHint={title} activeOpacity={0.75}>
                <Ionicons name={value ? 'document-text-outline' : 'cloud-upload-outline'} size={16} color={value ? colors.success : colors.primary} />
                <Text style={[styles.dropZoneText, !!value && { color: colors.success }]} numberOfLines={1}>
                    {value || 'Browse Files'}
                </Text>
            </TouchableOpacity>
            {error && <Text style={styles.errorText}>This document is required</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: '#fff', borderRadius: 16, padding: 18, alignItems: 'center',
        borderWidth: 1, borderColor: colors.line, marginBottom: 14,
    },
    cardFilled: { borderColor: colors.success },
    cardError: { borderColor: colors.danger },
    iconCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.surfaceMuted, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
    iconCircleFilled: { backgroundColor: colors.successLight },
    title: { fontSize: 14.5, fontWeight: '700', color: colors.text, marginBottom: 3, textAlign: 'center' },
    subtitle: { fontSize: 11.5, color: colors.muted, textAlign: 'center', marginBottom: 14 },
    dropZone: {
        borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', borderRadius: 10,
        paddingVertical: 11, paddingHorizontal: 20, backgroundColor: colors.inputBg, minWidth: 140, maxWidth: '100%', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8,
    },
    dropZoneFilled: { borderStyle: 'solid', borderColor: colors.success, backgroundColor: colors.successLight },
    dropZoneText: { flexShrink: 1, fontSize: 12.5, fontWeight: '600', color: colors.primary },
    errorText: { fontSize: 11, color: colors.danger, marginTop: 8, fontWeight: '600' },
});
