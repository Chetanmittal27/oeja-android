import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Card, Pill, Tile } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { useRekhaHospitals } from "@/features/rekha/hooks/rekhaHooks";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { ui } from "@/theme/ui";

export function HospitalsScreen() {
  const navigation = useNavigation<any>();
  const setBooking = useBookingStore((s) => s.set);
  const q = useRekhaHospitals();
  const list = q.data ?? [];

  return (
    <Screen header={<TopBar title="Hospitals with Rekha" />}>
      <DataState loading={q.isLoading} error={q.isError} empty={list.length === 0} emptyMessage="No hospitals with Rekha are available right now." onRetry={() => q.refetch()}>
        <View style={{ gap: 10 }}>
          {list.map((h) => (
            <Pressable
              key={h.id}
              accessibilityRole="button"
              onPress={() => {
                setBooking({ hospital: h, department: h.departments.length === 1 ? h.departments[0] : "", duration: h.durations.length === 1 ? h.durations[0].code : "" });
                navigation.navigate("BookRekha");
              }}
            >
              <Card style={styles.row}>
                <Tile icon="hospital-box-outline" tone="purple" size={54} iconSize={26} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{h.name}</Text>
                  {!!(h.address || h.city) && <Text style={styles.sub}>{[h.address, h.city].filter(Boolean).join(", ")}</Text>}
                  <View style={styles.tags}>
                    <Pill label="Rekha available" tone="green" />
                    {h.departments.length > 0 && <Pill label={`${h.departments.length} department${h.departments.length > 1 ? "s" : ""}`} tone="grey" />}
                  </View>
                </View>
              </Card>
            </Pressable>
          ))}
        </View>
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, padding: 14, alignItems: "flex-start" },
  name: { fontSize: 16, fontWeight: "800", color: ui.text },
  sub: { fontSize: 12.5, color: ui.muted, marginTop: 2 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }
});
