import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';

interface ChipGroupProps {
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
}

export default function ChipGroup({ options, selected, onToggle }: ChipGroupProps) {
  return (
    <View style={styles.wrap}>
      {options.map((opt) => {
        const active = selected.includes(opt);
        return (
          <TouchableOpacity
            key={opt}
            style={[styles.chip, active && styles.chipActive]}
            onPress={() => onToggle(opt)}
            activeOpacity={0.75}
          >
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1.5, borderColor: '#e5e8ec', borderRadius: 20, paddingVertical: 9,
    paddingHorizontal: 14, backgroundColor: '#FAFBFC',
  },
  chipActive: { backgroundColor: '#0047AB', borderColor: '#0047AB' },
  chipText: { fontSize: 13, fontWeight: '600', color: '#555' },
  chipTextActive: { color: '#fff' },
});