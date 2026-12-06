import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton, Sheet } from "@/components/ui";
import { Chip } from "@/components/kit/Parts";
import FieldError from "@/features/registration/components/FieldError";
import { useFamilyStore, type FamilyMember } from "@/features/profile/store/familyStore";
import { SECURITY } from "@/config/security";
import { colors } from "@/theme/colors";
import { isValidAge, isValidPersonName } from "@/utils/validationUtils";

const relations = ["Spouse", "Son", "Daughter", "Father", "Mother", "Brother", "Sister", "Grandparent", "Grandchild", "Other"] as const;

const tints = [
  { bg: "#EEE9FB", fg: "#6B4FC4" },
  { bg: "#DDF3EF", fg: "#0F8B8D" },
  { bg: "#E6EEFC", fg: "#2C5FA8" },
  { bg: "#FAE6F2", fg: "#B8398A" }
];

interface Props {
  visible: boolean;
  onClose: () => void;
  /** Called with the new member once it has been saved. */
  onAdded?: (member: FamilyMember) => void;
}

export function AddFamilyMemberSheet({ visible, onClose, onAdded }: Props) {
  const members = useFamilyStore((s) => s.members);
  const addMember = useFamilyStore((s) => s.addMember);

  const [name, setName] = useState("");
  const [relation, setRelation] = useState<string>("");
  const [age, setAge] = useState("");
  const [city, setCity] = useState("");
  const [errors, setErrors] = useState<{ name?: string; relation?: string; age?: string; form?: string }>({});

  const close = () => {
    setName("");
    setRelation("");
    setAge("");
    setCity("");
    setErrors({});
    onClose();
  };

  const ageNum = /^\d{1,3}$/.test(age.trim()) ? Number(age.trim()) : NaN;
  const isMinor = Number.isFinite(ageNum) && ageNum < 18;

  const submit = () => {
    const next: typeof errors = {};
    if (!isValidPersonName(name)) next.name = "Enter the full name (letters only, at least 2 characters)";
    if (!relation) next.relation = "Select how they are related to you";
    if (!isValidAge(ageNum)) next.age = "Enter an age between 0 and 120";
    if (members.length >= SECURITY.input.maxFamilyMembers) next.form = `You can add up to ${SECURITY.input.maxFamilyMembers} family members`;
    setErrors(next);
    if (Object.keys(next).length) return;

    const trimmed = name.trim();
    const member: FamilyMember = {
      id: `fm-${Date.now().toString(36)}`,
      name: trimmed,
      relation,
      age: ageNum,
      initials: trimmed[0].toUpperCase(),
      tint: tints[members.length % tints.length],
      status: isMinor ? "Parent consent" : "Managed",
      city: city.trim() || undefined,
      minor: isMinor
    };
    if (!addMember(member)) {
      setErrors({ form: "Could not add this member. Please check the details." });
      return;
    }
    onAdded?.(member);
    close();
  };

  return (
    <Sheet visible={visible} onClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.scroll}>
          <Text style={styles.title}>Add family member</Text>
          <Text style={styles.desc}>They get their own Oeja ID. You can manage their care from your account.</Text>

          <Text style={styles.label}>FULL NAME</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Ramesh Sharma"
            placeholderTextColor={colors.placeholder}
            maxLength={SECURITY.input.nameMax}
            autoCapitalize="words"
            style={[styles.input, !!errors.name && styles.inputError]}
            accessibilityLabel="Full name"
          />
          <FieldError message={errors.name} />

          <Text style={styles.label}>RELATION</Text>
          <View style={styles.chips}>
            {relations.map((r) => (
              <Chip key={r} label={r} selected={relation === r} onPress={() => setRelation(r)} />
            ))}
          </View>
          <FieldError message={errors.relation} />

          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>AGE</Text>
              <TextInput
                value={age}
                onChangeText={(t) => setAge(t.replace(/\D/g, "").slice(0, 3))}
                placeholder="Years"
                placeholderTextColor={colors.placeholder}
                keyboardType="number-pad"
                style={[styles.input, !!errors.age && styles.inputError]}
                accessibilityLabel="Age"
              />
              <FieldError message={errors.age} />
            </View>
            <View style={{ flex: 2 }}>
              <Text style={styles.label}>CITY (OPTIONAL)</Text>
              <TextInput
                value={city}
                onChangeText={setCity}
                placeholder="e.g. Bengaluru"
                placeholderTextColor={colors.placeholder}
                maxLength={40}
                autoCapitalize="words"
                style={styles.input}
                accessibilityLabel="City"
              />
            </View>
          </View>

          {isMinor ? (
            <View style={styles.note}>
              <Text style={styles.noteText}>Members under 18 are marked as minors and need your consent for bookings and records.</Text>
            </View>
          ) : null}
          <FieldError message={errors.form} />

          <PrimaryButton label="Add member" icon="account-plus-outline" onPress={submit} style={{ marginTop: 18 }} />
          <PrimaryButton label="Cancel" variant="soft" onPress={close} style={{ marginTop: 10 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 560 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  desc: { fontSize: 13.5, color: colors.textMuted, lineHeight: 19, marginTop: 4 },
  label: { marginTop: 16, marginBottom: 6, fontSize: 10.5, fontWeight: "800", letterSpacing: 1.4, color: colors.muted },
  input: { height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.inputBg, paddingHorizontal: 14, fontSize: 15.5, color: colors.text },
  inputError: { borderColor: colors.danger },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  row: { flexDirection: "row", gap: 12 },
  note: { marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: colors.amberBg },
  noteText: { fontSize: 12.5, color: colors.amberText, lineHeight: 18 }
});
