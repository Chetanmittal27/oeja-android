import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Card, Chip, Pill, Tile } from "@/components/kit/Parts";
import { Screen, TopBar } from "@/components/kit/ScreenFrame";
import { demoHospitals } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { ui } from "@/theme/ui";

const FILTERS = ["All", "Rekha available", "Government", "24×7 ER", "ABHA linked"] as const;

export function HospitalsScreen() {
  const navigation = useNavigation<any>();
  const setBooking = useBookingStore((s) => s.set);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const list = demoHospitals.filter((h) => {
    switch (filter) {
      case "Rekha available": return h.rekha === "available";
      case "Government": return h.kind === "Government";
      case "24×7 ER": return h.er;
      case "ABHA linked": return h.abha;
      default: return true;
    }
  });

  return (
    <Screen header={<TopBar title="Hospitals near you" />}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} style={{ marginHorizontal: -16 }}>
        {FILTERS.map((f) => <Chip key={f} label={f} selected={filter === f} onPress={() => setFilter(f)} />)}
      </ScrollView>
      <View style={{ gap: 10, marginTop: 14 }}>
        {list.map((h) => (
          <Pressable
            key={h.id}
            accessibilityRole="button"
            onPress={() => {
              if (h.rekha === "available") {
                setBooking({ hospital: h.name });
                navigation.navigate("BookRekha");
              }
            }}
          >
            <Card style={styles.row}>
              <Tile icon="hospital-box-outline" tone="purple" size={54} iconSize={26} />
              <View style={{ flex: 1 }}>
                <Text style={styles.name}>{h.name}</Text>
                <Text style={styles.sub}>{h.kind} · {h.km} km{h.opd ? ` · ${h.opd}` : ""}</Text>
                <View style={styles.tags}>
                  {h.rekha === "available" && <Pill label="Rekha available" tone="green" />}
                  {h.rekha === "soon" && <Pill label={h.rekhaNote ?? "Rekha soon"} tone="amber" />}
                  {h.er && <Pill label="ER 24×7" tone="grey" />}
                  {h.abha && <Pill label="ABHA linked" tone="grey" />}
                </View>
              </View>
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { paddingHorizontal: 16, gap: 8 },
  row: { flexDirection: "row", gap: 12, padding: 14, alignItems: "flex-start" },
  name: { fontSize: 16, fontWeight: "800", color: ui.text },
  sub: { fontSize: 12.5, color: ui.muted, marginTop: 2 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }
});
