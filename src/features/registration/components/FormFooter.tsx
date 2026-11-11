import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface FormFooterProps {
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  showBack?: boolean;
  /** Disables the Next button while a request is running. */
  busy?: boolean;
}

export default function FormFooter({ onBack, onNext, nextLabel = 'Next step', showBack = true, busy = false }: FormFooterProps) {
  return (
    <View style={styles.footer}>
      <View style={styles.buttonRow}>
        {showBack && (
          <TouchableOpacity style={styles.backButton} onPress={onBack} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={16} color={colors.slate} />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity style={[styles.nextButtonFlex, busy && { opacity: 0.6 }]} onPress={onNext} disabled={busy} activeOpacity={0.85}>
          <Text style={styles.nextButtonText}>{busy ? 'Please wait…' : nextLabel}</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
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
    paddingBottom: 20,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -3 },
    elevation: 6,
  },
  buttonRow: { flexDirection: 'row', gap: 12 },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.trackOff,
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
  },
  nextButtonText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
