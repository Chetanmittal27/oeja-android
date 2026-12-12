import { useRef, useState } from "react";
import { Alert, StyleSheet, Switch, Text, TextInput, View, type TextInputProps } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePreventRemove } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { DataState } from "@/components/ui";
import { Chip } from "@/components/kit/Parts";
import { useAuthStore } from "@/features/auth/store/authStore";
import { FACILITY_SUGGESTIONS, MAX_BEDS, MAX_FACILITIES, MAX_FACILITY_LENGTH, hasBeds, hasFleet, hasHomeDelivery, type Address, type Beds } from "@/features/partnerDashboard/services/partnerService";
import { getErrorMessage, toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { ActionButton, InfoCard, ReviewScreen, referenceOf } from "../components/AdminReviewUi";
import { initialsOf } from "../components/AdminPortalUi";
import { partnerDirectoryKey, adminPartnerService, type ActivePartner, type PartnerUpdate } from "../services/adminPartnerService";
import { partnerIcon } from "./panels/AdminPartnersPanel";

type Props = NativeStackScreenProps<AppStackParamList, "AdminActivePartnerEdit">;
const addressFields: [keyof Address, string][] = [["street", "Street address"], ["city", "City"], ["state", "State"], ["zipCode", "Postal code"], ["landmark", "Landmark"]];
const bedFields: [keyof Beds, string][] = [["totalICUBeds", "Total ICU beds"], ["availableICUBeds", "Available ICU beds"], ["totalGeneralBeds", "Total general beds"], ["availableGeneralBeds", "Available general beds"]];

function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <View style={styles.field}>
    <Text style={styles.label}>{label}</Text>
    <TextInput {...props} accessibilityLabel={label} placeholderTextColor={colors.adminOutline}
      style={[styles.input, props.multiline && styles.multiline]} />
  </View>;
}

function Toggle({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (value: boolean) => void; disabled: boolean }) {
  return <View style={styles.toggle}><Text style={styles.label}>{label}</Text>
    <Switch accessibilityLabel={label} value={value} onValueChange={onChange} disabled={disabled} />
  </View>;
}

export function AdminActivePartnerEditScreen({ navigation, route }: Props) {
  const admin = useAuthStore((s) => s.user);
  const id = route.params?.id ?? "";
  const key = [...partnerDirectoryKey(admin?.id), "detail", id] as const;
  const query = useQuery({
    queryKey: key, queryFn: ({ signal }) => adminPartnerService.get(id, signal),
    enabled: !!id && admin?.role === "admin",
  });
  const goBack = () => navigation.canGoBack() ? navigation.goBack() : navigation.navigate("AdminActivePartners");

  return (
    <ReviewScreen initials={initialsOf(admin?.name ?? "Admin")} tab="partners" title="Manage Partner" accent={query.data?.partnerType ?? ""}
      icon={partnerIcon(query.data?.partnerType ?? "")} reference={referenceOf(id)} status="ACTIVE" onBack={goBack}
      onTab={(tab) => navigation.popTo("AdminHome", { tab })}>
      <DataState loading={query.isLoading} error={query.isError} onRetry={() => query.refetch()}
        empty={!query.data} emptyMessage="No active partner was found.">
        {query.data && <PartnerForm key={id} profile={query.data} adminId={admin?.id} navigation={navigation} />}
      </DataState>
    </ReviewScreen>
  );
}

const facilityList = (text: string) => text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
const bedInput = (beds: Beds) => ({
  totalICUBeds: String(beds.totalICUBeds), availableICUBeds: String(beds.availableICUBeds),
  totalGeneralBeds: String(beds.totalGeneralBeds), availableGeneralBeds: String(beds.availableGeneralBeds),
});

function PartnerForm({ profile, adminId, navigation }: { profile: ActivePartner; adminId?: string; navigation: Props["navigation"] }) {
  const qc = useQueryClient();
  const key = [...partnerDirectoryKey(adminId), "detail", profile.id] as const;
  const [draft, setDraft] = useState<PartnerUpdate>({});
  const [services, setServices] = useState<string | null>(null);
  const [beds, setBeds] = useState<ReturnType<typeof bedInput> | null>(null);
  const [error, setError] = useState("");
  const version = useRef<ActivePartner | null>(null);
  const baseline = version.current ?? profile;
  const edited = Object.keys(draft).length > 0 || services !== null || beds !== null;
  const reset = () => { version.current = null; setDraft({}); setServices(null); setBeds(null); setError(""); };
  const remember = () => { version.current ??= profile; };
  const change = (value: PartnerUpdate) => { remember(); setDraft((current) => ({ ...current, ...value })); setError(""); };

  const saving = useMutation({
    mutationFn: (patch: PartnerUpdate) => adminPartnerService.update(baseline, patch),
    onSuccess: (saved) => {
      qc.setQueryData(key, saved);
      reset();
      void qc.invalidateQueries({ queryKey: partnerDirectoryKey(adminId) });
    },
  });

  usePreventRemove(edited || saving.isPending, ({ data }) => {
    if (saving.isPending) return;
    Alert.alert("Discard partner edits?", "Your unsaved changes will be lost.", [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard edits", style: "destructive", onPress: () => navigation.dispatch(data.action) },
    ]);
  });

  const address = draft.address ?? baseline.address;
  const hours = draft.operatingHours ?? baseline.operatingHours;
  const ambulance = draft.ambulance ?? baseline.ambulance;
  const text = services ?? baseline.facilities.join("\n");
  const proposed = facilityList(text);
  const suggestions = FACILITY_SUGGESTIONS[baseline.partnerType].filter((label) =>
    !proposed.some((existing) => existing.toLowerCase() === label.toLowerCase()));
  const disabled = saving.isPending;
  const formBeds = beds ?? bedInput(baseline.beds);

  function save() {
    setError("");
    const payload = { ...draft };
    if (services !== null) {
      if (proposed.length > MAX_FACILITIES || proposed.some((value) => value.length > MAX_FACILITY_LENGTH)) {
        return setError(`Use up to ${MAX_FACILITIES} services with ${MAX_FACILITY_LENGTH} characters or fewer per line.`);
      }
      if (new Set(proposed.map((value) => value.toLowerCase())).size !== proposed.length) return setError("List each service only once.");
      payload.facilities = proposed;
    }
    if (beds) {
      if (Object.values(beds).some((value) => !/^\d{1,5}$/.test(value) || Number(value) > MAX_BEDS)) {
        return setError(`Enter each bed count as a whole number between 0 and ${MAX_BEDS.toLocaleString("en-IN")}.`);
      }
      const parsed = { totalICUBeds: Number(beds.totalICUBeds), availableICUBeds: Number(beds.availableICUBeds),
        totalGeneralBeds: Number(beds.totalGeneralBeds), availableGeneralBeds: Number(beds.availableGeneralBeds) };
      if (parsed.availableICUBeds > parsed.totalICUBeds || parsed.availableGeneralBeds > parsed.totalGeneralBeds) {
        return setError("Available beds cannot exceed total beds.");
      }
      payload.beds = parsed;
    }
    if (payload.clinicName !== undefined && payload.clinicName.trim().length < 2) return setError("Enter the organization name.");
    saving.mutate(payload);
  }

  return (
    <>
      <InfoCard icon="office-building-outline" title="Organization">
        <Field label="Organization name" value={draft.clinicName ?? baseline.clinicName} editable={!disabled} maxLength={150} onChangeText={(clinicName) => change({ clinicName })} />
        <Field label="Official email" value={draft.officialEmail ?? baseline.officialEmail} editable={!disabled} maxLength={254}
          autoCapitalize="none" keyboardType="email-address" onChangeText={(officialEmail) => change({ officialEmail })} />
        <Field label="Official phone" value={draft.officialPhone ?? baseline.officialPhone} editable={!disabled} maxLength={30}
          keyboardType="phone-pad" onChangeText={(officialPhone) => change({ officialPhone })} />
        <Field label="Description" value={draft.description ?? baseline.description} editable={!disabled} maxLength={2000} multiline
          onChangeText={(description) => change({ description })} />
      </InfoCard>
      <InfoCard icon="map-marker-outline" title="Address and hours">
        {addressFields.map(([field, label]) => <Field key={field} label={label} value={address[field]} editable={!disabled}
          maxLength={field === "zipCode" ? 20 : field === "street" ? 240 : field === "landmark" ? 150 : 100} onChangeText={(value) => change({ address: { ...address, [field]: value } })} />)}
        <Toggle label="Open 24 hours" value={hours.is24x7} disabled={disabled} onChange={(is24x7) => change({ operatingHours: { ...hours, is24x7 } })} />
        {!hours.is24x7 && <>
          <Field label="Opening time (HH:MM)" value={hours.openTime} editable={!disabled} maxLength={5} onChangeText={(openTime) => change({ operatingHours: { ...hours, openTime } })} />
          <Field label="Closing time (HH:MM)" value={hours.closeTime} editable={!disabled} maxLength={5} onChangeText={(closeTime) => change({ operatingHours: { ...hours, closeTime } })} />
        </>}
      </InfoCard>
      <InfoCard icon="medical-bag" title="Services and facilities" tone="teal">
        <Field label="Listed services (one per line)" value={text} editable={!disabled} multiline maxLength={MAX_FACILITIES * (MAX_FACILITY_LENGTH + 1)}
          onChangeText={(value) => { remember(); setServices(value); setError(""); }} />
        <View style={styles.options}>
          {suggestions.map((label) => <Chip key={label} label={label} disabled={disabled}
            onPress={() => { remember(); setServices([...proposed, label].join("\n")); setError(""); }} />)}
        </View>
      </InfoCard>
      {hasBeds(baseline.partnerType) && <InfoCard icon="bed-outline" title="Bed capacity">
        {bedFields.map(([field, label]) => <Field key={field} label={label} value={formBeds[field]} editable={!disabled}
          keyboardType="number-pad" maxLength={5} onChangeText={(value) => { remember(); setBeds({ ...formBeds, [field]: value }); setError(""); }} />)}
      </InfoCard>}
      {hasFleet(baseline.partnerType) && <InfoCard icon="ambulance" title="Fleet settings">
        <Field label="Vehicle registration" value={ambulance.vehicleNumber} editable={!disabled} maxLength={24}
          autoCapitalize="characters" onChangeText={(vehicleNumber) => change({ ambulance: { ...ambulance, vehicleNumber } })} />
        <Toggle label="Available for dispatch" value={ambulance.isAvailable} disabled={disabled}
          onChange={(isAvailable) => change({ ambulance: { ...ambulance, isAvailable } })} />
      </InfoCard>}
      {hasHomeDelivery(baseline.partnerType) && <InfoCard icon="truck-delivery-outline" title="Delivery">
        <Toggle label="Home delivery" value={draft.homeDelivery ?? baseline.homeDeliveryAvailable} disabled={disabled}
          onChange={(homeDelivery) => change({ homeDelivery })} />
      </InfoCard>}
      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      {saving.isError && <Text style={styles.error} accessibilityRole="alert">{getErrorMessage(saving.error)}</Text>}
      {saving.isSuccess && !edited && <Text style={styles.success} accessibilityLiveRegion="polite">Partner profile saved.</Text>}
      {saving.isError && toApiError(saving.error).status === 409 && (
        <ActionButton label="Reload profile and discard edits" icon="refresh" color={colors.adminBlue} onPress={() => {
          reset(); saving.reset(); void qc.invalidateQueries({ queryKey: key });
        }} />
      )}
      <ActionButton label="Save changes" icon="content-save-outline" color={colors.adminTeal} busy={disabled} disabled={disabled || !edited} onPress={save} />
    </>
  );
}

const styles = StyleSheet.create({
  field: { gap: 4, marginBottom: 10 },
  label: { color: colors.adminTextSoft, fontSize: 14, fontWeight: "700", flexShrink: 1 },
  input: { minHeight: 44, paddingHorizontal: 10, borderWidth: 1, borderRadius: 10, borderColor: colors.adminLine, backgroundColor: colors.adminBg, color: colors.adminInk },
  multiline: { minHeight: 88, paddingVertical: 9, textAlignVertical: "top" },
  toggle: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, paddingVertical: 6 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  error: { color: colors.dangerDark, fontSize: 14, lineHeight: 20 },
  success: { color: colors.success, fontSize: 14 },
});
