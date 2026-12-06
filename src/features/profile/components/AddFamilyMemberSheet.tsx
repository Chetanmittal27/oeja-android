import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { PrimaryButton, Sheet, Toggle } from "@/components/ui";
import FieldError from "@/features/registration/components/FieldError";
import { useGrantAccess } from "@/features/profile/hooks/profileHooks";
import { colors } from "@/theme/colors";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

interface Props {
  visible: boolean;
  onClose: () => void;
}

/** Grants another Oeja patient account access (POST /patients/family-access). The person must already have a patient account. */
export function AddFamilyMemberSheet({ visible, onClose }: Props) {
  const grant = useGrantAccess();
  const [email, setEmail] = useState("");
  const [canView, setCanView] = useState(true);
  const [canBook, setCanBook] = useState(false);
  const [canTrack, setCanTrack] = useState(false);
  const [error, setError] = useState<string | undefined>();
  const [done, setDone] = useState<string | undefined>();

  const close = () => {
    setEmail("");
    setCanView(true);
    setCanBook(false);
    setCanTrack(false);
    setError(undefined);
    setDone(undefined);
    onClose();
  };

  const submit = () => {
    setError(undefined);
    if (!EMAIL.test(email.trim()) || email.trim().length > 254) return setError("Enter a valid email address");
    if (!canView && !canBook && !canTrack) return setError("Choose at least one permission");
    grant.mutate(
      { email, flags: { canBook, canTrack, canView } },
      {
        onSuccess: (message) => setDone(message || "Access saved."),
        onError: () => setError("Could not save access. Please try again.")
      }
    );
  };

  const perms = [
    { label: "See my records", value: canView, set: setCanView },
    { label: "Book Rekha & scans for me", value: canBook, set: setCanBook },
    { label: "Track my visits", value: canTrack, set: setCanTrack }
  ];

  return (
    <Sheet visible={visible} onClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={styles.scroll}>
          <Text style={styles.title}>Add family member</Text>
          <Text style={styles.desc}>Enter the email of their Oeja patient account and choose what they can do. You can revoke it any time.</Text>

          {done ? (
            <>
              <View style={styles.note}><Text style={styles.noteText}>{done}</Text></View>
              <PrimaryButton label="Done" onPress={close} style={{ marginTop: 18 }} />
            </>
          ) : (
            <>
              <Text style={styles.label}>EMAIL</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                placeholderTextColor={colors.placeholder}
                maxLength={254}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={[styles.input, !!error && styles.inputError]}
                accessibilityLabel="Email"
              />

              <Text style={styles.label}>THEY CAN</Text>
              {perms.map((p) => (
                <View key={p.label} style={styles.permRow}>
                  <Text style={styles.permText}>{p.label}</Text>
                  <Toggle value={p.value} onChange={p.set} label={p.label} />
                </View>
              ))}
              <FieldError message={error} />

              <PrimaryButton label={grant.isPending ? "Saving..." : "Add member"} icon="account-plus-outline" onPress={grant.isPending ? undefined : submit} style={{ marginTop: 18 }} />
              <PrimaryButton label="Cancel" variant="soft" onPress={close} style={{ marginTop: 10 }} />
            </>
          )}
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
  permRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 10 },
  permText: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.text, paddingRight: 10 },
  note: { marginTop: 14, padding: 12, borderRadius: 12, backgroundColor: colors.amberBg },
  noteText: { fontSize: 13, color: colors.amberText, lineHeight: 18 }
});
