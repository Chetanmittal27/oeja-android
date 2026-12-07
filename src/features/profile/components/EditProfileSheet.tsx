import React, { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton, Sheet } from "@/components/ui";
import { Chip } from "@/components/kit/Parts";
import FieldError from "@/features/registration/components/FieldError";
import { useUpdateProfile } from "@/features/profile/hooks/profileHooks";
import { BLOOD_GROUPS, type FullProfile } from "@/features/profile/services/profileService";
import { colors } from "@/theme/colors";

const GENDERS = ["Male", "Female", "Other"] as const;

/** Edits only what PUT /patients/profile accepts: bloodGroup, phone, gender, medicalHistory. */
export function EditProfileSheet({ visible, onClose, profile }: { visible: boolean; onClose: () => void; profile: FullProfile }) {
  const update = useUpdateProfile();
  const [phone, setPhone] = useState(profile.phone);
  const [gender, setGender] = useState(profile.gender);
  const [bloodGroup, setBloodGroup] = useState(profile.bloodGroup);
  const [history, setHistory] = useState(profile.medicalHistory);
  const [error, setError] = useState<string | undefined>();

  useEffect(() => {
    if (visible) {
      setPhone(profile.phone);
      setGender(profile.gender);
      setBloodGroup(profile.bloodGroup);
      setHistory(profile.medicalHistory);
      setError(undefined);
    }
  }, [visible, profile]);

  const save = () => {
    const digits = phone.replace(/[^\d+]/g, "");
    if (phone.trim() && (digits.length < 7 || digits.length > 15)) return setError("Enter a valid phone number");
    setError(undefined);
    update.mutate(
      { phone: phone.trim(), gender, bloodGroup, medicalHistory: history.trim() },
      { onSuccess: () => { onClose(); Alert.alert("Profile saved"); }, onError: () => setError("Could not save your changes. Please try again.") }
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.scroll}>
          <Text style={styles.title}>Edit profile</Text>

          <Text style={styles.label}>PHONE</Text>
          <TextInput value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={20} placeholder="Phone number" placeholderTextColor={colors.placeholder} style={styles.input} accessibilityLabel="Phone" />

          <Text style={styles.label}>GENDER</Text>
          <View style={styles.chips}>
            {GENDERS.map((g) => (
              <Chip key={g} label={g} selected={gender.toLowerCase() === g.toLowerCase()} onPress={() => setGender(g)} />
            ))}
          </View>

          <Text style={styles.label}>BLOOD GROUP</Text>
          <View style={styles.chips}>
            {BLOOD_GROUPS.map((b) => (
              <Chip key={b} label={b} selected={bloodGroup === b} onPress={() => setBloodGroup(b)} />
            ))}
          </View>

          <Text style={styles.label}>MEDICAL HISTORY</Text>
          <TextInput value={history} onChangeText={setHistory} multiline maxLength={1000} placeholder="Conditions, surgeries, long-term medicines" placeholderTextColor={colors.placeholder} style={[styles.input, styles.multi]} accessibilityLabel="Medical history" />
          <FieldError message={error} />

          <PrimaryButton label={update.isPending ? "Saving..." : "Save"} onPress={update.isPending ? undefined : save} style={{ marginTop: 18 }} />
          <PrimaryButton label="Cancel" variant="soft" onPress={onClose} style={{ marginTop: 10 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  scroll: { maxHeight: 560 },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  label: { marginTop: 16, marginBottom: 6, fontSize: 10.5, fontWeight: "800", letterSpacing: 1.4, color: colors.muted },
  input: { height: 50, borderRadius: 14, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.inputBg, paddingHorizontal: 14, fontSize: 15.5, color: colors.text },
  multi: { height: 100, paddingTop: 12, textAlignVertical: "top" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 }
});
