import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface PartnerFooterProps {
    onSaveDraft?: () => void;
    onContinue: () => void;
    continueLabel?: string;
}

export default function PartnerFooter({ onSaveDraft, onContinue, continueLabel = 'Continue' }: PartnerFooterProps) {
    return (
        <View style={styles.footer}>
            <View style={styles.row}>
                <TouchableOpacity style={styles.saveDraft} onPress={onSaveDraft} activeOpacity={0.7}>
                    <Ionicons name="bookmark-outline" size={16} color={colors.slate} />
                    <Text style={styles.saveDraftText}>Save Draft</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.continueBtn} onPress={onContinue} activeOpacity={0.85}>
                    <Text style={styles.continueText}>{continueLabel}</Text>
                    <Ionicons name="arrow-forward" size={18} color="#fff" />
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    footer: {
        borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: '#fff',
        paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20,
        shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: -3 }, elevation: 6,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
    saveDraft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    saveDraftText: { fontSize: 13, fontWeight: '600', color: colors.slate },
    continueBtn: {
        flex: 1, flexDirection: 'row', backgroundColor: colors.primary, paddingVertical: 15,
        borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 8,
    },
    continueText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});