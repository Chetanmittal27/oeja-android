import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface StepProgressProps {
  steps: string[];
  currentStep: number; // 1-indexed
}

export default function StepProgress({ steps, currentStep }: StepProgressProps) {
  return (
    <View style={styles.container}>
      <View style={styles.progressRow}>
        {steps.map((step, idx) => {
          const stepNum = idx + 1;
          const isActive = stepNum === currentStep;
          const isCompleted = stepNum < currentStep;

          return (
            <React.Fragment key={step}>
              <View style={styles.stepItem}>
                <View
                  style={[
                    styles.circle,
                    isCompleted && styles.circleCompleted,
                    isActive && styles.circleActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.circleText,
                      (isCompleted || isActive) && styles.circleTextActive,
                    ]}
                  >
                    {stepNum}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.stepText,
                    isActive && styles.stepTextActive,
                    isCompleted && styles.stepTextCompleted,
                  ]}
                  numberOfLines={1}
                >
                  {step}
                </Text>
              </View>
              {idx < steps.length - 1 && (
                <View
                  style={[
                    styles.connector,
                    isCompleted && styles.connectorCompleted,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 16,
    paddingHorizontal: 16,
  },
  progressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    alignItems: 'center',
    flex: 1,
  },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E0E0E0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  circleCompleted: {
    backgroundColor: '#0047AB',
  },
  circleActive: {
    backgroundColor: '#0047AB',
    borderWidth: 2,
    borderColor: '#CCE0FF',
  },
  circleText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#666',
  },
  circleTextActive: {
    color: '#FFF',
  },
  stepText: {
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  stepTextActive: {
    color: '#0047AB',
    fontWeight: '600',
  },
  stepTextCompleted: {
    color: '#333',
  },
  connector: {
    flex: 1,
    height: 2,
    backgroundColor: '#E0E0E0',
    marginHorizontal: 4,
    marginBottom: 20,
  },
  connectorCompleted: {
    backgroundColor: '#0047AB',
  },
});
