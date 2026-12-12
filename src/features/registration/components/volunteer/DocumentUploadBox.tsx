import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { pickRegistrationDocument } from '@/features/registration/utils/documentPicker';
import { colors } from "@/theme/colors";

interface DocumentUploadBoxProps {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle: string;
    value: string | null;
    error?: boolean;
    onPicked: (fileName: string) => void;
    onError: (message: string) => void;
}

export default function DocumentUploadBox({ icon, title, subtitle, value, error, onPicked, onError }: DocumentUploadBoxProps) {
    const browse = async () => {
        const result = await pickRegistrationDocument();
        if (result.status === 'picked') onPicked(result.file.name);
        else if (result.status === 'error') onError(result.message);
    };

    const openCamera = async () => {
        try {
            const permission = await ImagePicker.requestCameraPermissionsAsync();
            if (!permission.granted) {
                onError('Camera permission is required to take a photo.');
                return;
            }
            const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.8 });
            if (!result.canceled && result.assets?.[0]) {
                const asset = result.assets[0];
                const fileName = asset.fileName ?? asset.uri.split('/').pop() ?? `${title.replace(/\s+/g, '_')}.jpg`;
                onPicked(fileName);
            }
        } catch {
            onError('Something went wrong while opening the camera. Please try again.');
        }
    };

    return (
        <View style={[styles.card, value && styles.cardFilled, error && styles.cardError]}>
            <View style={[styles.iconCircle, value && styles.iconCircleFilled]}>
                <Ionicons name={value ? 'checkmark-circle' : icon} size={22} color={value ? colors.success : colors.primary} />
            </View>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.subtitle} numberOfLines={value ? 1 : 2}>{value || subtitle}</Text>

            <View style={styles.actionRow}>
                <TouchableOpacity style={styles.actionBtn} onPress={openCamera} accessibilityRole="button" accessibilityHint={title} activeOpacity={0.75}>
                    <Ionicons name="camera-outline" size={15} color={colors.primary} />
                    <Text style={styles.actionText}>Camera</Text>
                </TouchableOpacity>
                <View style={styles.divider} />
                <TouchableOpacity style={styles.actionBtn} onPress={browse} accessibilityRole="button" accessibilityHint={title} activeOpacity={0.75}>
                    <Ionicons name="document-attach-outline" size={15} color={colors.primary} />
                    <Text style={styles.actionText}>Browse</Text>
                </TouchableOpacity>
            </View>
            {error && <Text style={styles.errorText}>This document is required</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    card: {
        borderWidth: 1.5, borderColor: colors.border, borderStyle: 'dashed', borderRadius: 14,
        paddingVertical: 20, paddingHorizontal: 16, alignItems: 'center', backgroundColor: colors.inputBg, marginBottom: 14,
    },
    cardFilled: { borderStyle: 'solid', borderColor: colors.success, backgroundColor: colors.successLight },
    cardError: { borderColor: colors.danger },
    iconCircle: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.surfaceMuted, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
    iconCircleFilled: { backgroundColor: '#fff' },
    title: { fontSize: 14.5, fontWeight: '700', color: colors.text, marginBottom: 4, textAlign: 'center' },
    subtitle: { fontSize: 11.5, color: colors.muted, textAlign: 'center', marginBottom: 14, paddingHorizontal: 8 },
    actionRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
    actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 5 },
    actionText: { fontSize: 12.5, fontWeight: '700', color: colors.primary },
    divider: { width: 1, height: 14, backgroundColor: colors.border },
    errorText: { fontSize: 11, color: colors.danger, marginTop: 10, fontWeight: '600' },
});
