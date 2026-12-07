import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Card, Chip, Pill, Tile } from "@/components/kit/Parts";
import { PrimaryButton, Screen, SquareButton, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { useRekhaHospitals } from "@/features/rekha/hooks/rekhaHooks";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import type { RekhaHospital } from "@/features/rekha/types/rekhaTypes";
import { ui } from "@/theme/ui";

const cityOf = (h: RekhaHospital) => h.city.split(",")[0]?.trim() || "Other";

export function HospitalsScreen() {
  const navigation = useNavigation<any>();
  const setBooking = useBookingStore((s) => s.set);
  const q = useRekhaHospitals();
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("All");
  const [openId, setOpenId] = useState("");
  const all = q.data ?? [];

  const cities = useMemo(() => [...new Set(all.map(cityOf))].sort(), [all]);
  const list = useMemo(() => {
    const term = search.trim().toLowerCase();
    return all.filter((h) => (city === "All" || cityOf(h) === city)
      && (!term || [h.name, h.fullAddress, ...h.departments].join(" ").toLowerCase().includes(term)));
  }, [all, city, search]);

  const choose = (h: RekhaHospital) => {
    setBooking({ hospital: h, department: h.departments.length === 1 ? h.departments[0] : "", duration: h.durations.length === 1 ? h.durations[0].code : "" });
    navigation.navigate("BookRekha");
  };

  return (
    <Screen header={<TopBar title="Hospitals with Rekha" subtitle={q.data ? `${all.length} hospital${all.length === 1 ? "" : "s"} · live` : undefined}
      right={<SquareButton icon="refresh" label="Refresh hospitals" onPress={() => void q.refetch()} />} />}>
      <View style={styles.search}>
        <MaterialCommunityIcons name="magnify" size={22} color={ui.muted} />
        <TextInput value={search} onChangeText={setSearch} placeholder="Search hospital, area or department" placeholderTextColor={ui.muted}
          style={styles.searchInput} returnKeyType="search" accessibilityLabel="Search hospitals" />
        {!!search && <Pressable onPress={() => setSearch("")} accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={10}>
          <MaterialCommunityIcons name="close-circle" size={20} color={ui.muted} />
        </Pressable>}
      </View>
      {cities.length > 1 && (
        <View style={styles.chips}>
          {["All", ...cities].map((c) => <Chip key={c} label={c} selected={city === c} onPress={() => setCity(c)} />)}
        </View>
      )}

      <DataState loading={q.isLoading} error={q.isError} empty={all.length === 0} emptyMessage="No hospitals with Rekha are available yet. Please check again soon." onRetry={() => q.refetch()}>
        {list.length === 0 ? <Text style={styles.none}>No hospital matches your search.</Text> : (
          <View style={{ gap: 12 }}>
            {list.map((h) => {
              const open = openId === h.id;
              return (
                <Card key={h.id} style={styles.card}>
                  <Pressable android_ripple={{ color: ui.primaryTint }} onPress={() => setOpenId(open ? "" : h.id)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.head}>
                    <Tile icon="hospital-building" tone="purple" size={52} iconSize={26} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.name}>{h.name}</Text>
                      <View style={styles.addrRow}>
                        <MaterialCommunityIcons name="map-marker" size={16} color={ui.primary} style={{ marginTop: 1 }} />
                        <Text style={styles.addr}>{h.fullAddress || "Address not available"}</Text>
                      </View>
                    </View>
                    <MaterialCommunityIcons name={open ? "chevron-up" : "chevron-down"} size={24} color={ui.muted} />
                  </Pressable>

                  <View style={styles.tags}>
                    <Pill label="Rekha available" tone="green" />
                    <Pill label="Home pick-up & drop" tone="amber" />
                    {h.departments.length > 0 && <Pill label={`${h.departments.length} department${h.departments.length > 1 ? "s" : ""}`} tone="blue" />}
                    {h.durations.length > 0 && <Pill label={h.durations.map((d) => d.label).join(" · ")} tone="grey" />}
                  </View>

                  {open && (
                    <View style={styles.more}>
                      {h.departments.length > 0 && <Detail icon="stethoscope" title="Departments" text={h.departments.join(", ")} />}
                      {h.gates.length > 0 && <Detail icon="gate" title="Meeting gates" text={h.gates.join(", ")} />}
                    </View>
                  )}
                  <PrimaryButton title="Book Rekha here" onPress={() => choose(h)} />
                </Card>
              );
            })}
          </View>
        )}
      </DataState>
    </Screen>
  );
}

function Detail({ icon, title, text }: { icon: keyof typeof MaterialCommunityIcons.glyphMap; title: string; text: string }) {
  return (
    <View style={styles.detail}>
      <MaterialCommunityIcons name={icon} size={18} color={ui.primary} />
      <View style={{ flex: 1 }}>
        <Text style={styles.detailTitle}>{title}</Text>
        <Text style={styles.detailText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  search: { flexDirection: "row", alignItems: "center", gap: 8, height: 50, paddingHorizontal: 14, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border },
  searchInput: { flex: 1, fontSize: 15, color: ui.text, paddingVertical: 0 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  none: { textAlign: "center", color: ui.muted, fontSize: 14, paddingVertical: 24 },
  card: { padding: 14, gap: 12, elevation: 2 },
  head: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  name: { fontSize: 17, fontWeight: "800", color: ui.text },
  addrRow: { flexDirection: "row", gap: 4, marginTop: 4 },
  addr: { flex: 1, fontSize: 13.5, lineHeight: 19, color: ui.textSoft },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  more: { gap: 10, padding: 12, borderRadius: 14, backgroundColor: ui.primaryTint },
  detail: { flexDirection: "row", gap: 10 },
  detailTitle: { fontSize: 12, fontWeight: "800", color: ui.primary, textTransform: "uppercase" },
  detailText: { fontSize: 13.5, color: ui.text, marginTop: 1 }
});
