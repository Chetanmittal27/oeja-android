import { Text, StyleSheet } from 'react-native';
import { colors } from "@/theme/colors";

export default function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <Text style={styles.error}>{message}</Text>;
}

const styles = StyleSheet.create({
  error: { fontSize: 11, color: colors.danger, marginTop: 4, fontWeight: '600' },
});
