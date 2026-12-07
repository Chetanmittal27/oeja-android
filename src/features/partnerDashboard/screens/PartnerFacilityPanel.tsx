import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View, type TextInputProps } from "react-native";
import { isValidTime, isValidPin, partnerService, type FacilityInput, type PartnerProfile } from "@/features/partnerDashboard/services/partnerService";
import { useLoad } from "@/features/doctor/components/useLoad";
import { Field, Section, StateMessage, adminStyles } from "@/features/admin/components/AdminUi";
import { isValidAddress, isValidOrgMobile, isValidOrgName, normalizeIndianMobile } from "@/features/registration/utils/registrationValidation";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

const toForm = (p: PartnerProfile): FacilityInput => ({
  clinicName: p.clinicName,
  officialPhone: p.officialPhone,
  address: { ...p.address },
  operatingHours: { ...p.operatingHours }
});

const PLACE = /^[\p{L} .'-]{2,60}$/u;

/** Returns the first problem with the form, or null. Mirrors the registration rules. */
function validate(f: FacilityInput): string | null {
  if (!isValidOrgName(f.clinicName)) return "Enter the facility name (2 to 150 characters).";
  if (!isValidOrgMobile(f.officialPhone)) return "Enter a 10-digit Indian mobile number starting with 6, 7, 8 or 9.";
  if (!isValidAddress(f.address.street)) return "Enter the street address (3 to 300 characters).";
  if (f.address.city.trim() && !PLACE.test(f.address.city.trim())) return "Enter a valid city name.";
  if (f.address.state.trim() && !PLACE.test(f.address.state.trim())) return "Enter a valid state name.";
  if (f.address.zipCode.trim() && !isValidPin(f.address.zipCode)) return "Enter a 6-digit PIN code.";
  const h = f.operatingHours;
  if (!h.is24x7 && (h.openTime || h.closeTime)) {
    if (!isValidTime(h.openTime) || !isValidTime(h.closeTime)) return "Enter opening and closing times in 24-hour HH:MM, for example 09:00 and 21:00.";
    if (h.openTime >= h.closeTime) return "The closing time must be after the opening time.";
  }
  return null;
}

export function PartnerFacilityPanel({ onProfile }: { onProfile?: (profile: PartnerProfile) => void }) {
  const { data, setData, error, loading, retry } = useLoad(partnerService.profile);
  const [form, setForm] = useState<FacilityInput | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data && !form) setForm(toForm(data));
  }, [data, form]);

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
  if (error || !data || !form) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load your facility" body={error ?? undefined} actionLabel="Try again" onAction={retry} />;

  const setAddress = (k: keyof FacilityInput["address"]) => (v: string) => setForm({ ...form, address: { ...form.address, [k]: v } });
  const setHours = (k: "openTime" | "closeTime") => (v: string) => setForm({ ...form, operatingHours: { ...form.operatingHours, [k]: v.trim() } });

  const save = async () => {
    if (saving) return;
    const next = { ...form, officialPhone: normalizeIndianMobile(form.officialPhone) };
    const problem = validate(next);
    if (problem) return Alert.alert("Check your details", problem);
    setSaving(true);
    try {
      const updated = await partnerService.saveFacility(next, data);
      setData(updated);
      setForm(toForm(updated));
      onProfile?.(updated);
      Alert.alert("Saved", "Your facility details were updated.");
    } catch (e) {
      Alert.alert("Couldn't save", toApiError(e).message);
    } finally {
      setSaving(false);
    }
  };

  const input = (label: string, value: string, onChange: (v: string) => void, props?: TextInputProps) => (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} style={styles.input} placeholderTextColor={colors.placeholder} accessibilityLabel={label} {...props} />
    </View>
  );

  return (
    <ScrollView contentContainerStyle={adminStyles.scroll} keyboardShouldPersistTaps="handled">
      <Section icon="card-account-details-outline" title="Account">
        <Field label="Partner type" value={data.partnerType} />
        <Field label="Contact person" value={data.contactName} />
        <Field label="Sign-in email" value={data.email} />
        <Field label="Licence / registration number" value={data.licenseNumber} />
        <Text style={styles.note}>To change these, contact Oeja SwasthSetu support.</Text>
      </Section>

      <Section icon="office-building-outline" title="General information">
        {input("Facility name", form.clinicName, (v) => setForm({ ...form, clinicName: v }), { maxLength: 150 })}
        {input("Contact number", form.officialPhone, (v) => setForm({ ...form, officialPhone: v.replace(/[^\d+\s-]/g, "") }), { keyboardType: "phone-pad", maxLength: 18, placeholder: "98765 43210" })}
      </Section>

      <Section icon="map-marker-outline" title="Location">
        {input("Street address", form.address.street, setAddress("street"), { maxLength: 300, multiline: true, style: [styles.input, styles.multi] })}
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>{input("City", form.address.city, setAddress("city"), { maxLength: 60 })}</View>
          <View style={{ flex: 1 }}>{input("State", form.address.state, setAddress("state"), { maxLength: 60 })}</View>
        </View>
        <View style={styles.pair}>
          <View style={{ flex: 1 }}>{input("PIN code", form.address.zipCode, (v) => setAddress("zipCode")(v.replace(/\D/g, "")), { keyboardType: "number-pad", maxLength: 6 })}</View>
          <View style={{ flex: 1 }}>{input("Landmark", form.address.landmark, setAddress("landmark"), { maxLength: 100 })}</View>
        </View>
      </Section>

      <Section icon="clock-outline" title="Operating hours">
        <View style={styles.rowBetween}>
          <Text style={styles.switchLabel}>Open 24/7</Text>
          <Switch
            value={form.operatingHours.is24x7}
            onValueChange={(v) => setForm({ ...form, operatingHours: { ...form.operatingHours, is24x7: v } })}
            trackColor={{ true: colors.teal, false: colors.trackOff }}
          />
        </View>
        {form.operatingHours.is24x7 ? null : (
          <View style={[styles.pair, { marginTop: 14 }]}>
            <View style={{ flex: 1 }}>{input("Opens", form.operatingHours.openTime, setHours("openTime"), { maxLength: 5, placeholder: "09:00", keyboardType: "numbers-and-punctuation" })}</View>
            <View style={{ flex: 1 }}>{input("Closes", form.operatingHours.closeTime, setHours("closeTime"), { maxLength: 5, placeholder: "21:00", keyboardType: "numbers-and-punctuation" })}</View>
          </View>
        )}
      </Section>

      <Pressable onPress={save} disabled={saving} accessibilityRole="button" style={[styles.btn, saving && { opacity: 0.55 }]}>
        {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Save Facility Settings</Text>}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  field: { marginBottom: 14 },
  label: { fontSize: 11, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.inputBg, paddingHorizontal: 14, fontSize: 15, color: colors.text },
  multi: { height: 84, paddingTop: 12, textAlignVertical: "top" },
  pair: { flexDirection: "row", gap: 12 },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  switchLabel: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.text },
  note: { fontSize: 12.5, color: colors.muted },
  btn: { height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 15.5 }
});
