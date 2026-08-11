import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface StepProgressProps {
  steps: string[];
  currentStep: number;
}

export default function StepProgress({ steps, currentStep }: StepProgressProps) {
  return (
    <View style={styles.container}>
      {steps.map((label, index) => {
        const stepNum = index + 1;
        const isCompleted = stepNum < currentStep;
        const isActive = stepNum === currentStep;
        return (
          <View key={label} style={styles.stepWrapper}>
            <View style={styles.circleRow}>
              <View style={[styles.circle, isCompleted && styles.circleCompleted, isActive && styles.circleActive]}>
                {isCompleted ? (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                ) : (
                  <Text style={[styles.circleText, isActive && styles.circleTextActive]}>{stepNum}</Text>
                )}
              </View>
              {index < steps.length - 1 && <View style={[styles.line, isCompleted && styles.lineCompleted]} />}
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]} numberOfLines={1}>{label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 50, paddingBottom: 20 },
  stepWrapper: { flex: 1, alignItems: 'center' },
  circleRow: { flexDirection: 'row', alignItems: 'center', width: '100%' },
  circle: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#ddd', justifyContent: 'center', alignItems: 'center' },
  circleCompleted: { backgroundColor: '#0F9D6C', borderColor: '#0F9D6C' },
  circleActive: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  circleText: { fontSize: 11, fontWeight: '700', color: '#999' },
  circleTextActive: { color: '#fff' },
  line: { flex: 1, height: 1.5, backgroundColor: '#ddd', marginHorizontal: 2 },
  lineCompleted: { backgroundColor: '#0F9D6C' },
  label: { fontSize: 9, color: '#999', marginTop: 6, fontWeight: '600', textAlign: 'center', textTransform: 'uppercase' },
  labelActive: { color: '#0047AB' },
});