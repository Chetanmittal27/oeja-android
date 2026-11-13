import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

export default function FieldError({ message }: { message?: string }) {
    if (!message) return null;
    return (
        <View style={styles.row}>
            <Ionicons name="alert-circle" size={13} color={colors.danger} />
            <Text style={styles.error}>{message}</Text>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 5 },
    error: { flex: 1, fontSize: 11.5, color: colors.danger, fontWeight: '600' },
});