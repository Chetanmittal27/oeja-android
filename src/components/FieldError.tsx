import { Text, StyleSheet } from 'react-native';

export default function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <Text style={styles.error}>{message}</Text>;
}

const styles = StyleSheet.create({
  error: { fontSize: 11, color: '#D64545', marginTop: 4, fontWeight: '600' },
});
