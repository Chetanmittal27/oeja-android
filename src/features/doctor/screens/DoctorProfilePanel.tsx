import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { doctorService, type ProfileInput } from "@/features/doctor/services/doctorService";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage, adminStyles } from "@/features/admin/components/AdminUi";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

export function DoctorProfilePanel() {
  const { data, error, loading, retry } = useLoad(doctorService.profile);
  const [form, setForm] = useState<ProfileInput | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data && !form) setForm({
      designation: data.designation,
      hospital: data.hospital,
      specialization: data.specialization,
      consultationFee: data.consultationFee,
      appointmentExtra5Fee: data.appointmentExtra5Fee,
      appointmentExtra10Fee: data.appointmentExtra10Fee,
      bio: data.bio,
    });
  }, [data, form]);

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
  if (error || !data || !form) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load your profile" body={error ?? undefined} actionLabel="Try again" onAction={retry} />;

  const set = (k: keyof ProfileInput) => (v: string) => setForm({ ...form, [k]: v });
  const save = async () => {
    if (saving) return;
    const fees = [form.consultationFee, form.appointmentExtra5Fee, form.appointmentExtra10Fee];
    if (fees.some((value) => value.trim() && !/^\d+(\.\d{1,2})?$/.test(value.trim()))) {
      return Alert.alert("Check the fees", "Enter amounts in rupees with up to two decimal places.");
    }
    setSaving(true);
    try {
      await doctorService.saveProfile(form);
      Alert.alert("Saved", "Your professional profile was updated.");
    } catch (e) {
      Alert.alert("Couldn't save", toApiError(e).message);
    } finally {
      setSaving(false);
    }
  };

  const field = (label: string, k: keyof ProfileInput, extra?: object) => (
    <View style={{ marginBottom: 14 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={form[k]} onChangeText={set(k)} style={[styles.input, extra]} placeholderTextColor={colors.placeholder} accessibilityLabel={label} keyboardType={k.endsWith("Fee") ? "decimal-pad" : "default"} maxLength={k === "bio" ? 1000 : 120} />
    </View>
  );

  return (
    <ScrollView contentContainerStyle={adminStyles.scroll} keyboardShouldPersistTaps="handled">
      <View style={adminStyles.card}>
        <Text style={styles.title}>{data.name ? `Dr. ${data.name}` : "Doctor"}</Text>
        <Text style={styles.sub}>{data.email}</Text>
      </View>
      <View style={adminStyles.card}>
        <Text style={styles.title}>Clinical identity</Text>
        <View style={{ height: 12 }} />
        {field("Designation", "designation")}
        {field("Hospital / clinic", "hospital")}
        {field("Specialization", "specialization")}
        {field("Bio", "bio", { height: 110, textAlignVertical: "top", paddingTop: 12 })}
      </View>
      <View style={adminStyles.card}>
        <Text style={styles.title}>Appointment pricing</Text>
        <Text style={styles.sub}>Each add-on is added to the first 5 minutes. Clear an add-on to stop offering that duration. Your appointment slot length must fit the full visit.</Text>
        <View style={{ height: 12 }} />
        {field("First 5 minutes (₹)", "consultationFee")}
        {field("Additional 5 minutes (₹)", "appointmentExtra5Fee")}
        {field("Additional 10 minutes (₹)", "appointmentExtra10Fee")}
        <Pressable onPress={save} disabled={saving} style={[styles.btn, saving && { opacity: 0.55 }]}>
          {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Save Profile</Text>}
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 17, fontWeight: "800", color: colors.text },
  sub: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  label: { fontSize: 11, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.inputBg, paddingHorizontal: 14, fontSize: 15, color: colors.text },
  btn: { height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 15.5 },
});
