import React, { useEffect, useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Pill } from "@/components/kit/Parts";
import { PrimaryButton, SquareButton, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { BookingFrame, sharedStyles as c } from "@/features/rekha/components/booking/BookingUi";
import { useRekhaHospitals } from "@/features/rekha/hooks/rekhaHooks";
import { formatMinutes } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import type { RekhaHospital } from "@/features/rekha/types/rekhaTypes";
import { SECURITY } from "@/config/security";
import { sanitizeInput } from "@/security/sanitize";
import { ui } from "@/theme/ui";

const cityOf = (h: RekhaHospital) => h.city.split(",")[0]?.trim() || "Other";
const SEARCH_DELAY_MS = 400;

/** The value, once it has stopped changing for `delay` ms. */
function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

export function HospitalsScreen() {
  const navigation = useNavigation<any>();
  const set = useBookingStore((s) => s.set);
  const [text, setText] = useState("");
  const [city, setCity] = useState("All");
  const search = useDebounced(text.trim(), SEARCH_DELAY_MS);
  const q = useRekhaHospitals(search);
  const all = q.data ?? [];
  const searching = text.trim() !== search || (q.isFetching && q.isPlaceholderData);

  const cities = useMemo(() => [...new Set(all.map(cityOf))].sort(), [all]);
  const list = useMemo(() => all.filter((h) => city === "All" || cityOf(h) === city), [all, city]);
  useEffect(() => { if (city !== "All" && !cities.includes(city)) setCity("All"); }, [cities, city]);

  const choose = (h: RekhaHospital) => {
    const { duration, department } = useBookingStore.getState();
    set({
      hospital: h,
      department: h.departments.includes(department) ? department : h.departments.length === 1 ? h.departments[0] : "",
      // A day package this hospital does not offer is dropped; "by the hour" is not tied to a hospital.
      duration: duration === "hourly" || h.durations.some((d) => d.code === duration) ? duration : ""
    });
    useBookingStore.getState().setStep(useBookingStore.getState().patientId ? 2 : 1);
    const routes = navigation.getState?.()?.routes ?? [];
    if (navigation.canGoBack() && routes[routes.length - 2]?.name === "BookRekha") navigation.goBack();
    else navigation.navigate("BookRekha");
  };

  return (
    <BookingFrame
      header={<TopBar title="Hospitals with Rekha" subtitle={q.data ? `${all.length} hospital${all.length === 1 ? "" : "s"}` : undefined} right={<SquareButton icon="refresh" label="Refresh hospitals" onPress={() => void q.refetch()} />} />}
    >
      <View style={s.search}>
        <MaterialCommunityIcons name="magnify" size={24} color={ui.muted} />
        <TextInput
          value={text}
          onChangeText={(v) => setText(sanitizeInput(v, SECURITY.input.searchMax))}
          placeholder="Search by hospital, department or city"
          placeholderTextColor={ui.muted}
          style={s.searchInput}
          returnKeyType="search"
          autoCorrect={false}
          accessibilityLabel="Search hospitals"
        />
        {text ? (
          <Pressable onPress={() => setText("")} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search">
            <MaterialCommunityIcons name="close-circle" size={22} color={ui.muted} />
          </Pressable>
        ) : null}
      </View>

      {cities.length > 1 ? (
        <View style={[c.chips, s.cities]}>
          {["All", ...cities].map((name) => (
            <Pressable key={name} onPress={() => setCity(name)} accessibilityRole="button" accessibilityState={{ selected: city === name }} style={[c.chip, city === name && c.chipOn]}>
              <Text style={[c.chipText, city === name && c.chipTextOn]}>{name}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      {searching && q.data ? <Text style={s.searching}>Searching…</Text> : null}

      <DataState
        loading={q.isLoading}
        error={q.isError && !q.data}
        empty={!q.isLoading && !q.isError && list.length === 0}
        emptyMessage={search ? `No hospitals match "${search}". Search matches whole words, such as a hospital name, department or city. Try another word or clear the search.` : "Hospitals appear here once Rekha booking is enabled for them."}
        onRetry={() => q.refetch()}
      >
        <View style={s.list}>
          {list.map((h) => (
            <View key={h.id} style={c.card}>
              <View style={s.head}>
                <MaterialCommunityIcons name="hospital-building" size={30} color={ui.primary} />
                <View style={s.flex}>
                  <Text style={s.name}>{h.name}</Text>
                  <Text style={s.addr}>{h.fullAddress || "Address not available"}</Text>
                </View>
              </View>
              <View style={s.tags}>
                {h.departments.length > 0 ? <Pill label={`${h.departments.length} department${h.departments.length > 1 ? "s" : ""}`} tone="blue" /> : null}
                {h.durations.map((d) => <Pill key={d.code} label={`${d.label}, up to ${formatMinutes(d.minutes)}`} tone="grey" />)}
              </View>
              {h.departments.length > 0 ? <Text style={s.depts}>{h.departments.join(", ")}</Text> : null}
              {h.gates.length > 0 ? <Text style={s.depts}>Meeting gates: {h.gates.join(", ")}</Text> : null}
              <PrimaryButton title="Book Rekha here" onPress={() => choose(h)} />
            </View>
          ))}
        </View>
      </DataState>
    </BookingFrame>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  search: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56, paddingHorizontal: 14, borderRadius: 16, backgroundColor: ui.card, borderWidth: 1, borderColor: ui.border },
  searchInput: { flex: 1, fontSize: 16, color: ui.text, paddingVertical: 10 },
  cities: { marginTop: 12 },
  searching: { fontSize: 14.5, color: ui.textSoft, marginTop: 10 },
  list: { gap: 14, marginTop: 14 },
  head: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  name: { fontSize: 18, fontWeight: "800", color: ui.text },
  addr: { fontSize: 14.5, lineHeight: 20, color: ui.textSoft, marginTop: 3 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  depts: { fontSize: 14.5, lineHeight: 20, color: ui.textSoft }
});
