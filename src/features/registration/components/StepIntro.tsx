import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface StepIntroProps {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
}

/** Title block at the top of every registration step: icon badge + title, subtitle underneath. */
export default function StepIntro({ icon, title, subtitle }: StepIntroProps) {
    return (
        <View style={styles.wrap}>
            <View style={styles.titleRow}>
                <View style={styles.badge}>
                    <Ionicons name={icon} size={22} color={colors.primary} />
                </View>
                <Text style={styles.title}>{title}</Text>
            </View>
            {!!subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
        </View>
    );
}

const styles = StyleSheet.create({
    wrap: { marginBottom: 18 },
    titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    badge: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primaryLight, justifyContent: 'center', alignItems: 'center' },
    title: { flex: 1, fontSize: 22, fontWeight: '700', color: colors.text },
    subtitle: { fontSize: 13, color: colors.muted, lineHeight: 19, marginTop: 10 },
});