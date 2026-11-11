import React, { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Avatar, Card, IconTile, Pill, RoundIconButton, Screen, type IconName } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";

type Kind = "scan" | "lab" | "rx" | "bill";
interface VaultRecord { id: string; title: string; member: string; date: string; source: string; kind: Kind; month: string; urgent?: boolean; route: "ScanReport" | "VaultRecord" }

const records: VaultRecord[] = [
  { id: "1", title: "Chest X-ray + Oeja report", member: "Ramesh", date: "21 Oct", source: "OejaScan", kind: "scan", month: "OCTOBER 2026", urgent: true, route: "ScanReport" },
  { id: "2", title: "Lipid profile", member: "Ramesh", date: "12 Oct", source: "Dr Lal PathLabs", kind: "lab", month: "OCTOBER 2026", route: "VaultRecord" },
  { id: "3", title: "Prescription — Cardiology", member: "Ramesh", date: "3 Oct", source: "AIIMS", kind: "rx", month: "OCTOBER 2026", route: "VaultRecord" },
  { id: "4", title: "Pharmacy bill", member: "Ramesh", date: "3 Oct", source: "added by Rekha", kind: "bill", month: "OCTOBER 2026", route: "VaultRecord" },
  { id: "5", title: "Thyroid (TSH)", member: "Sunita", date: "18 Sep", source: "Metropolis", kind: "lab", month: "SEPTEMBER 2026", route: "VaultRecord" }
];

const kindStyle: Record<Kind, { icon: IconName; bg: string; fg: string }> = {
  scan: { icon: "line-scan", bg: "#E6EEFC", fg: colors.primary },
  lab: { icon: "file-document-outline", bg: "#ECEBFB", fg: colors.indigo },
  rx: { icon: "pill", bg: "#E1F5EA", fg: colors.success },
  bill: { icon: "wallet-outline", bg: "#FFF3DA", fg: colors.warning }
};

const people = [
  { id: "all", label: "Everyone", letter: "All" },
  { id: "Sunita", label: "Sunita", letter: "S", bg: colors.purpleLight, fg: colors.purple },
  { id: "Ramesh", label: "Ramesh", letter: "R", bg: "#DDF3EF", fg: colors.teal },
  { id: "Ankit", label: "Ankit", letter: "A", bg: "#E6EEFC", fg: colors.primary },
  { id: "Riya", label: "Riya", letter: "R", bg: colors.pinkLight, fg: colors.pink }
];

const filters: { id: "all" | Kind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "scan", label: "Scans" },
  { id: "lab", label: "Lab tests" },
  { id: "rx", label: "Prescriptions" },
  { id: "bill", label: "Bills" }
];

export function VaultScreen() {
  const open = useOpenRoute();
  const [person, setPerson] = useState("all");
  const [filter, setFilter] = useState<"all" | Kind>("all");

  const groups = useMemo(() => {
    const list = records.filter((r) => (person === "all" || r.member === person) && (filter === "all" || r.kind === filter));
    const out: { month: string; items: VaultRecord[] }[] = [];
    list.forEach((r) => {
      const g = out.find((x) => x.month === r.month);
      if (g) g.items.push(r);
      else out.push({ month: r.month, items: [r] });
    });
    return out;
  }, [person, filter]);

  return (
    <Screen inTabs>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Health Vault</Text>
          <Text style={styles.sub}>4 members · 63 records · 2.1 / 10 GB</Text>
        </View>
        <RoundIconButton icon="magnify" size={44} onPress={() => Alert.alert("Search", "Search is not connected in this prototype.")} label="Search" />
        <RoundIconButton icon="plus" size={44} bg={colors.primary} fg="#fff" bordered={false} onPress={() => open("ScanUpload")} label="Add record" />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.peopleScroll} contentContainerStyle={styles.people}>
        {people.map((p) => {
          const on = p.id === person;
          return (
            <Pressable key={p.id} onPress={() => setPerson(p.id)} style={styles.person} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <View style={[styles.ring, on && styles.ringOn]}>
                {p.id === "all" ? (
                  <View style={styles.all}><Text style={styles.allText}>All</Text></View>
                ) : (
                  <Avatar letter={p.letter} bg={p.bg!} fg={p.fg!} size={52} />
                )}
              </View>
              <Text style={[styles.personLabel, on && { color: colors.text }]}>{p.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
        {filters.map((f) => {
          const on = f.id === filter;
          return (
            <Pressable key={f.id} onPress={() => setFilter(f.id)} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={[styles.chipText, on && { color: "#fff" }]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Pressable style={styles.banner} onPress={() => open("Abha")} accessibilityRole="button">
        <IconTile icon="card-account-details-outline" bg="#FDE9D8" fg={colors.orange} size={44} radius={13} />
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>5 new records found in ABHA</Text>
          <Text style={styles.bannerSub}>From Safdarjung Hospital</Text>
        </View>
        <Pill label="Import" bg="#FFF0C9" color="#B87A00" size={13} />
      </Pressable>

      {groups.map((g) => (
        <View key={g.month}>
          <Text style={styles.month}>{g.month}</Text>
          <Card divided>
            {g.items.map((r) => {
              const k = kindStyle[r.kind];
              return (
                <Pressable key={r.id} style={styles.row} onPress={() => open(r.route)} accessibilityRole="button">
                  <IconTile icon={k.icon} bg={k.bg} fg={k.fg} size={46} radius={14} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowTitle}>{r.title}</Text>
                    <Text style={styles.rowSub}>{r.member} · {r.date} · {r.source}</Text>
                  </View>
                  {r.urgent ? <Pill label="Urgent" bg={colors.dangerLight} color={colors.danger} size={13} /> : <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />}
                </Pressable>
              );
            })}
          </Card>
        </View>
      ))}

      {groups.length === 0 ? <Text style={styles.empty}>No records match this filter.</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 10, paddingTop: 14 },
  title: { fontSize: 25, fontWeight: "800", color: colors.text },
  sub: { fontSize: 13, color: colors.muted, marginTop: 2 },
  peopleScroll: { marginTop: 14, marginHorizontal: -16 },
  people: { paddingHorizontal: 14, gap: 12 },
  person: { alignItems: "center", gap: 6 },
  ring: { width: 66, height: 66, borderRadius: 33, borderWidth: 2.5, borderColor: "transparent", alignItems: "center", justifyContent: "center" },
  ringOn: { borderColor: colors.primary },
  all: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.navy, alignItems: "center", justifyContent: "center" },
  allText: { color: "#fff", fontSize: 17, fontWeight: "800" },
  personLabel: { fontSize: 13.5, fontWeight: "600", color: colors.slate },
  filterScroll: { marginTop: 14, marginHorizontal: -16, paddingLeft: 16, flexGrow: 0 },
  chip: { height: 38, paddingHorizontal: 18, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 15, fontWeight: "600", color: colors.slate },
  banner: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#FFF6EC", borderRadius: 16, borderWidth: 1, borderColor: "#FBE6D0", padding: 14, marginTop: 16 },
  bannerTitle: { fontSize: 15, fontWeight: "800", color: colors.text },
  bannerSub: { fontSize: 12.5, color: colors.muted, marginTop: 2 },
  month: { fontSize: 12.5, fontWeight: "700", letterSpacing: 0.4, color: colors.muted, marginTop: 22, marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  rowTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  rowSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  empty: { textAlign: "center", color: colors.muted, marginTop: 40, fontSize: 14 }
});
