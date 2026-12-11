import { useMemo, useState, type PropsWithChildren } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, Chip, Tile } from "@/components/kit/Parts";
import { OutlineButton, PrimaryButton, Screen, SquareButton, TopBar } from "@/components/kit/ScreenFrame";
import { useRekhaHospitals } from "@/features/rekha/hooks/rekhaHooks";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import type { RekhaHospital } from "@/features/rekha/types/rekhaTypes";
import { ui } from "@/theme/ui";

const cityOf = (hospital: RekhaHospital) => hospital.city.split(",")[0]?.trim() || "Other";
const EMPTY: RekhaHospital[] = [];

export function HospitalsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const setBooking = useBookingStore((state) => state.set);
  const hospitals = useRekhaHospitals();
  const { refetch } = hospitals;
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [openId, setOpenId] = useState("");
  const all = hospitals.data ?? EMPTY;
  const cities = useMemo(() => [...new Set(all.map(cityOf))].sort((a, b) => a.localeCompare(b)), [all]);
  const selectedCity = cities.includes(city) ? city : "";
  const term = search.trim().toLowerCase();
  const results = all.filter((hospital) => (!selectedCity || cityOf(hospital) === selectedCity)
    && (!term || [hospital.name, hospital.city, hospital.fullAddress, ...hospital.departments].join(" ").toLowerCase().includes(term)));

  function choose(hospital: RekhaHospital) {
    setBooking({
      hospital,
      department: hospital.departments.length === 1 ? hospital.departments[0] : "",
      duration: hospital.durations.length === 1 ? hospital.durations[0].code : "",
    });
    navigation.popTo("BookRekha");
  }

  function backToBooking() {
    navigation.popTo("BookRekha");
  }

  return (
    <Screen header={
      <TopBar title="Hospitals with Rekha"
        subtitle={all.length ? `${all.length} ${all.length === 1 ? "hospital" : "hospitals"}` : undefined}
        right={<SquareButton icon="refresh" label="Refresh hospitals" onPress={() => void refetch()} />} />
    } contentStyle={styles.content}>
      {!hospitals.data && hospitals.isPending ? (
        <View style={styles.loading} accessibilityLiveRegion="polite">
          <ActivityIndicator color={ui.primary} />
          <Text style={styles.copy}>Loading hospitals…</Text>
        </View>
      ) : !all.length && hospitals.isError ? (
        <DirectoryState icon="cloud-off-outline" title="Couldn’t load hospitals"
          message="Check your connection and try again." action="Try again" onAction={() => void refetch()} />
      ) : all.length === 0 ? (
        <DirectoryState icon="hospital-building" title="No hospitals offering Rekha"
          message="Hospitals appear here once Rekha booking is enabled for them."
          action={hospitals.isFetching ? "Checking…" : "Check availability"} onAction={() => void refetch()} busy={hospitals.isFetching}>
          <OutlineButton title="Back to booking" onPress={backToBooking} />
        </DirectoryState>
      ) : (
        <>
          <View style={styles.search}>
            <MaterialCommunityIcons name="magnify" size={22} color={ui.textSoft} />
            <TextInput value={search} onChangeText={setSearch} placeholder="Search hospitals or departments"
              placeholderTextColor={ui.textSoft} style={styles.searchInput} returnKeyType="search" accessibilityLabel="Search hospitals" />
            {!!search && <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clear}>
              <MaterialCommunityIcons name="close" size={20} color={ui.textSoft} />
            </Pressable>}
          </View>
          {cities.length > 1 && (
            <View style={styles.chips}>
              <Chip label="All areas" selected={!selectedCity} onPress={() => setCity("")} />
              {cities.map((area) => <Chip key={area} label={area} selected={selectedCity === area} onPress={() => setCity(area)} />)}
            </View>
          )}
          {hospitals.isError && <Text accessibilityRole="alert" style={styles.notice}>Showing the last loaded hospitals. Use Refresh to check availability.</Text>}
          {results.length === 0 ? (
            <DirectoryState icon="magnify-close" title="No matching hospitals"
              message="Try another hospital name, area or department." action="Clear filters"
              onAction={() => { setSearch(""); setCity(""); }} />
          ) : results.map((hospital) => {
            const expanded = openId === hospital.id;
            const bookable = !!hospital.departments.length && !!hospital.durations.length;

            return (
              <Card key={hospital.id} style={styles.hospital}>
                <Pressable onPress={() => setOpenId(expanded ? "" : hospital.id)}
                  accessibilityRole="button" accessibilityLabel={`Details for ${hospital.name}`}
                  accessibilityState={{ expanded }} style={styles.hospitalHeader}>
                  <Tile icon="hospital-building" tone="blue" size={46} iconSize={24} />
                  <View style={styles.hospitalText}>
                    <Text style={styles.name}>{hospital.name}</Text>
                    <Text style={styles.copy}>{hospital.fullAddress || hospital.city || "Address unavailable"}</Text>
                  </View>
                  <MaterialCommunityIcons name={expanded ? "chevron-up" : "chevron-down"} size={22} color={ui.textSoft} />
                </Pressable>
                {expanded && <View style={styles.details}>
                  {!!hospital.departments.length && <Text style={styles.copy}>Departments · {hospital.departments.join(", ")}</Text>}
                  {!!hospital.gates.length && <Text style={styles.copy}>Meeting gates · {hospital.gates.join(", ")}</Text>}
                  {!!hospital.durations.length && <Text style={styles.copy}>Visit lengths · {hospital.durations.map((item) => item.label).join(" and ")}</Text>}
                </View>}
                {bookable ? <OutlineButton title="Select hospital" onPress={() => choose(hospital)} /> :
                  <Text style={styles.notice}>Hospital visit booking is unavailable here.</Text>}
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}

function DirectoryState({ icon, title, message, action, onAction, busy, children }: PropsWithChildren<{
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
  title: string;
  message: string;
  action: string;
  onAction: () => void;
  busy?: boolean;
}>) {
  return (
    <Card style={styles.stateCard}>
      <View style={styles.stateIcon}><Tile icon={icon} tone="blue" size={54} iconSize={26} /></View>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateCopy}>{message}</Text>
      <PrimaryButton title={action} onPress={onAction} disabled={busy} />
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 4, gap: 12, width: "100%", maxWidth: 660, alignSelf: "center" },
  search: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 12, borderRadius: 16,
    backgroundColor: ui.card, borderWidth: 1, borderColor: ui.border },
  searchInput: { flex: 1, fontSize: 15, color: ui.text, paddingVertical: 10 },
  clear: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  loading: { alignItems: "center", paddingVertical: 30, gap: 10 },
  stateCard: { padding: 18, gap: 12, marginTop: 4 },
  stateIcon: { alignSelf: "center" },
  stateTitle: { textAlign: "center", color: ui.text, fontSize: 18, fontWeight: "800" },
  stateCopy: { textAlign: "center", color: ui.textSoft, fontSize: 14, lineHeight: 20, marginBottom: 4 },
  hospital: { gap: 12, padding: 14 },
  hospitalHeader: { flexDirection: "row", gap: 10, alignItems: "center", minHeight: 48 },
  hospitalText: { flex: 1, gap: 3 },
  name: { color: ui.text, fontSize: 16, fontWeight: "800" },
  copy: { color: ui.textSoft, fontSize: 14, lineHeight: 20 },
  details: { gap: 6, padding: 10, borderRadius: 10, backgroundColor: ui.primaryTint },
  notice: { color: ui.textSoft, fontSize: 13, lineHeight: 19 },
});
