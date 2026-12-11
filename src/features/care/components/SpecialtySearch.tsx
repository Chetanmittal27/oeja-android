import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";

interface Props {
  specialties: string[];
  selected: string;
  onSelect: (specialty: string) => void;
  disabled?: boolean;
}

export function SpecialtySearch({ specialties, selected, onSelect, disabled }: Props) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = open && !selected && terms.length
    ? specialties.filter((specialty) => terms.every((term) => specialty.toLowerCase().includes(term)))
    : [];

  function choose(specialty: string) {
    onSelect(specialty);
    setQuery("");
    setOpen(false);
    Keyboard.dismiss();
  }

  return (
    <View>
      <View style={styles.field}>
        <MaterialCommunityIcons name="magnify" size={22} color={colors.primary} />
        <TextInput
          accessibilityLabel="Search specialties"
          placeholder="Search by specialty"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={selected || query}
          onChangeText={(value) => {
            if (selected) onSelect("");
            setQuery(value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          autoCorrect={false}
          editable={!disabled}
          maxLength={100}
          returnKeyType="search"
          onSubmitEditing={() => { if (matches.length === 1) choose(matches[0]); }}
        />
        {!!(selected || query) && (
          <Pressable accessibilityRole="button" accessibilityLabel="Clear specialty search"
            disabled={disabled} hitSlop={8} onPress={() => { setQuery(""); onSelect(""); }}>
            <MaterialCommunityIcons name="close-circle-outline" size={20} color={colors.muted} />
          </Pressable>
        )}
      </View>
      {open && !disabled && !selected && terms.length > 0 && (
        <View style={styles.dropdown}>
          {matches.map((specialty) => (
            <Pressable key={specialty} accessibilityRole="button"
              onPress={() => choose(specialty)} style={({ pressed }) => [styles.option, pressed && styles.pressed]}>
              <Text style={styles.optionText}>{specialty}</Text>
              <MaterialCommunityIcons name="chevron-right" size={18} color={colors.primary} />
            </Pressable>
          ))}
          {!matches.length && <Text style={styles.empty} accessibilityLiveRegion="polite">No specialties match your search.</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.inputBg, borderRadius: 12, paddingHorizontal: 12 },
  input: { flex: 1, color: colors.text, minHeight: 46, paddingVertical: 10, fontSize: 15 },
  dropdown: { marginTop: 4, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.white, overflow: "hidden" },
  option: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: 12, gap: 8, minHeight: 44, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  optionText: { flex: 1, fontSize: 15, color: colors.text },
  pressed: { backgroundColor: colors.primaryLight },
  empty: { color: colors.textMuted, padding: 12 },
});
