import { useState } from 'react';
import { View, Text, TouchableOpacity, Modal, FlatList, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
        {icon && <Ionicons name={icon} size={16} color="#999" style={{ marginRight: 8 }} />}
        <Text style={[styles.text, !value && styles.placeholder]}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={16} color="#999" />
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
                  {item === value && <Ionicons name="checkmark" size={16} color="#0047AB" />}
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
  field: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#e5e8ec', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12, backgroundColor: '#FAFBFC' },
  text: { flex: 1, fontSize: 14, color: '#1a1a2e' },
  placeholder: { color: '#aaa' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '60%', paddingVertical: 8 },
  option: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 0.5, borderBottomColor: '#f0f0f0' },
  optionText: { fontSize: 15, color: '#333' },
  optionSelected: { color: '#0047AB', fontWeight: '600' },
});