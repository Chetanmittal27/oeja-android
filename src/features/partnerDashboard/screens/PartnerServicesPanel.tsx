import React, { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import {
  FACILITY_SUGGESTIONS, MAX_BEDS, MAX_FACILITIES, MAX_FACILITY_LENGTH,
  hasBeds, hasFleet, hasHomeDelivery, partnerService, type Beds, type PartnerProfile
} from "@/features/partnerDashboard/services/partnerService";
import { useLoad } from "@/features/doctor/components/useLoad";
import { Section, StateMessage, adminStyles } from "@/features/admin/components/AdminUi";
import { isValidVehicleNumber } from "@/features/registration/utils/registrationValidation";
import { stripUnsafeChars } from "@/security/sanitize";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

type BedKey = keyof Beds;
type BedForm = Record<BedKey, string>;
interface Form { facilities: string[]; beds: BedForm; vehicleNumber: string; isAvailable: boolean; homeDelivery: boolean }

const BED_FIELDS: { key: BedKey; label: string }[] = [
  { key: "totalICUBeds", label: "Total ICU beds" },
  { key: "availableICUBeds", label: "Available ICU beds" },
  { key: "totalGeneralBeds", label: "Total general beds" },
  { key: "availableGeneralBeds", label: "Available general beds" }
];

const toForm = (p: PartnerProfile): Form => ({
  facilities: p.facilities,
  beds: {
    totalICUBeds: String(p.beds.totalICUBeds),
    availableICUBeds: String(p.beds.availableICUBeds),
    totalGeneralBeds: String(p.beds.totalGeneralBeds),
    availableGeneralBeds: String(p.beds.availableGeneralBeds)
  },
  vehicleNumber: p.ambulance.vehicleNumber,
  isAvailable: p.ambulance.isAvailable,
  homeDelivery: p.homeDeliveryAvailable
});

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Returns the parsed beds, or an error message. */
function parseBeds(f: BedForm): Beds | string {
  const out = {} as Beds;
  for (const { key, label } of BED_FIELDS) {
    const raw = f[key].trim();
    if (!/^\d{1,5}$/.test(raw) || Number(raw) > MAX_BEDS) return `${label}: enter a whole number from 0 to ${MAX_BEDS}.`;
    out[key] = Number(raw);
  }
  if (out.availableICUBeds > out.totalICUBeds) return "Available ICU beds can't be more than the total.";
  if (out.availableGeneralBeds > out.totalGeneralBeds) return "Available general beds can't be more than the total.";
  return out;
}

export function PartnerServicesPanel({ onProfile }: { onProfile?: (profile: PartnerProfile) => void }) {
  const { data, setData, error, loading, retry } = useLoad(partnerService.profile);
  const [form, setForm] = useState<Form | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (data && !form) setForm(toForm(data));
  }, [data, form]);

  if (loading) return <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} />;
  if (error || !data || !form) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load your services" body={error ?? undefined} actionLabel="Try again" onAction={retry} />;

  const type = data.partnerType;
  const suggestions = FACILITY_SUGGESTIONS[type].filter((s) => !form.facilities.some((f) => sameName(f, s)));

  const addFacility = (value: string) => {
    const name = stripUnsafeChars(value).replace(/\s+/g, " ").trim().slice(0, MAX_FACILITY_LENGTH);
    if (!name) return;
    if (form.facilities.some((f) => sameName(f, name))) return setDraft("");
    if (form.facilities.length >= MAX_FACILITIES) return Alert.alert("Limit reached", `You can list up to ${MAX_FACILITIES} services.`);
    setForm({ ...form, facilities: [...form.facilities, name] });
    setDraft("");
  };
  const removeFacility = (name: string) => setForm({ ...form, facilities: form.facilities.filter((f) => f !== name) });

  const save = async () => {
    if (saving) return;
    if (form.facilities.length === 0) return Alert.alert("Add a service", "List at least one service you offer.");
    let beds: Beds | undefined;
    if (hasBeds(type)) {
      const parsed = parseBeds(form.beds);
      if (typeof parsed === "string") return Alert.alert("Check the bed counts", parsed);
      if (parsed.totalICUBeds + parsed.totalGeneralBeds === 0) return Alert.alert("Check the bed counts", "Enter at least one bed.");
      beds = parsed;
    }
    if (hasFleet(type) && !isValidVehicleNumber(form.vehicleNumber)) {
      return Alert.alert("Check the vehicle number", "Enter the registration number, for example DL 01 AB 1234.");
    }
    setSaving(true);
    try {
      const updated = await partnerService.saveServices({
        facilities: form.facilities,
        beds,
        ambulance: hasFleet(type) ? { vehicleNumber: form.vehicleNumber, isAvailable: form.isAvailable } : undefined,
        homeDeliveryAvailable: hasHomeDelivery(type) ? form.homeDelivery : undefined
      }, data);
      setData(updated);
      setForm(toForm(updated));
      onProfile?.(updated);
      Alert.alert("Saved", "Your services were updated.");
    } catch (e) {
      Alert.alert("Couldn't save", toApiError(e).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={adminStyles.scroll} keyboardShouldPersistTaps="handled">
      {hasBeds(type) ? (
        <Section icon="bed-outline" title="Hospital capacity">
          <View style={styles.bedGrid}>
            {BED_FIELDS.map(({ key, label }) => (
              <View key={key} style={styles.bedCell}>
                <Text style={styles.label}>{label}</Text>
                <TextInput
                  value={form.beds[key]}
                  onChangeText={(t) => setForm({ ...form, beds: { ...form.beds, [key]: t.replace(/\D/g, "") } })}
                  keyboardType="number-pad"
                  maxLength={5}
                  style={styles.input}
                  accessibilityLabel={label}
                />
              </View>
            ))}
          </View>
        </Section>
      ) : null}

      {hasFleet(type) ? (
        <Section icon="ambulance" title="Fleet management">
          <Text style={styles.label}>Vehicle number</Text>
          <TextInput
            value={form.vehicleNumber}
            onChangeText={(t) => setForm({ ...form, vehicleNumber: t.replace(/[^A-Za-z0-9 -]/g, "").toUpperCase() })}
            autoCapitalize="characters"
            maxLength={20}
            placeholder="DL 01 AB 1234"
            placeholderTextColor={colors.placeholder}
            style={styles.input}
            accessibilityLabel="Vehicle number"
          />
          <View style={[styles.rowBetween, { marginTop: 14 }]}>
            <Text style={styles.switchLabel}>Available for dispatch</Text>
            <Switch value={form.isAvailable} onValueChange={(v) => setForm({ ...form, isAvailable: v })} trackColor={{ true: colors.teal, false: colors.trackOff }} />
          </View>
        </Section>
      ) : null}

      {hasHomeDelivery(type) ? (
        <Section icon="truck-delivery-outline" title="Pharmacy services">
          <View style={styles.rowBetween}>
            <Text style={styles.switchLabel}>Offer home delivery for medicines</Text>
            <Switch value={form.homeDelivery} onValueChange={(v) => setForm({ ...form, homeDelivery: v })} trackColor={{ true: colors.teal, false: colors.trackOff }} />
          </View>
        </Section>
      ) : null}

      <Section icon="format-list-checks" title={type === "Lab" ? "Tests offered" : "Services offered"}>
        <View style={styles.chips}>
          {form.facilities.length === 0 ? <Text style={styles.muted}>No services listed yet.</Text> : form.facilities.map((f) => (
            <Pressable key={f} onPress={() => removeFacility(f)} accessibilityRole="button" accessibilityLabel={`Remove ${f}`} style={[styles.chip, styles.chipOn]}>
              <Text style={[styles.chipText, { color: colors.primary }]}>{f}</Text>
              <MaterialCommunityIcons name="close" size={14} color={colors.primary} />
            </Pressable>
          ))}
        </View>
        <View style={styles.addRow}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            onSubmitEditing={() => addFacility(draft)}
            maxLength={MAX_FACILITY_LENGTH}
            placeholder="Add a service"
            placeholderTextColor={colors.placeholder}
            returnKeyType="done"
            style={[styles.input, { flex: 1 }]}
            accessibilityLabel="New service"
          />
          <Pressable onPress={() => addFacility(draft)} accessibilityRole="button" accessibilityLabel="Add service" style={styles.addBtn}>
            <MaterialCommunityIcons name="plus" size={22} color={colors.white} />
          </Pressable>
        </View>
        {suggestions.length > 0 ? (
          <>
            <Text style={[styles.label, { marginTop: 14 }]}>Suggestions</Text>
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Pressable key={s} onPress={() => addFacility(s)} accessibilityRole="button" accessibilityLabel={`Add ${s}`} style={styles.chip}>
                  <MaterialCommunityIcons name="plus" size={14} color={colors.slate} />
                  <Text style={styles.chipText}>{s}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </Section>

      <Pressable onPress={save} disabled={saving} accessibilityRole="button" style={[styles.btn, saving && { opacity: 0.55 }]}>
        {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Save Services</Text>}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 11, fontWeight: "700", color: colors.muted, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 6 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.inputBg, paddingHorizontal: 14, fontSize: 15, color: colors.text },
  bedGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  bedCell: { flexGrow: 1, flexBasis: "45%" },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  switchLabel: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.text },
  muted: { fontSize: 14, color: colors.textMuted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.inputBg },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { fontWeight: "700", fontSize: 13.5, color: colors.slate },
  addRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  addBtn: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  btn: { height: 52, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 15.5 }
});
