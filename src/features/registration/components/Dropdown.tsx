import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from "@/theme/colors";

interface DropdownProps {
  placeholder: string;
  value: string;
  options: string[];
  onSelect: (value: string) => void;
  icon?: keyof typeof Ionicons.glyphMap;
}

export default function Dropdown({ placeholder, value, options, onSelect, icon }: DropdownProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity style={styles.field} onPress={() => setOpen(true)}>
        {icon && <Ionicons name={icon} size={16} color={colors.placeholder} style={{ marginRight: 8 }} />}
        <Text style={[styles.text, !value && styles.placeholder]}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={16} color={colors.placeholder} />
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <TouchableOpacity style={styles.overlay} activeOpacity={1} onPress={() => setOpen(false)}>
          <View style={styles.sheet}>
            <FlatList
              data={options}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.option} onPress={() => { onSelect(item); setOpen(false); }}>
                  <Text style={[styles.optionText, item === value && styles.optionSelected]}>{item}</Text>
                  {item === value && <Ionicons name="checkmark" size={16} color={colors.primary} />}
                </TouchableOpacity>
              )}
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: colors.inputBg },
  text: { flex: 1, fontSize: 14, color: colors.text },
  placeholder: { color: colors.placeholder },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '60%', paddingVertical: 8 },
  option: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: colors.line },
  optionText: { fontSize: 15, color: colors.slate },
  optionSelected: { color: colors.primary, fontWeight: '600' },
});