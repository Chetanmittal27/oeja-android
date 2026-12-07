import React, { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useMutation } from "@tanstack/react-query";
import { Avatar, Card, DataState, IconTile, RoundIconButton, Screen, type IconName } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { useVaultOverview, useVaultRecords } from "@/features/vault/hooks/vaultHooks";
import { vaultService } from "@/features/vault/services/vaultService";
import { getErrorMessage } from "@/services/api/apiError";
import type { VaultRecord } from "@/features/vault/types/vaultTypes";

type Kind = VaultRecord["type"];

const kindStyle: Record<Kind, { icon: IconName; bg: string; fg: string }> = {
  Report: { icon: "file-document-outline", bg: "#E6EEFC", fg: colors.primary },
  Lab: { icon: "flask-outline", bg: "#ECEBFB", fg: colors.indigo },
  Prescription: { icon: "pill", bg: "#E1F5EA", fg: colors.success },
  Bill: { icon: "wallet-outline", bg: "#FFF3DA", fg: colors.warning },
  Discharge: { icon: "hospital-building", bg: colors.orangeLight, fg: colors.orange },
  Photo: { icon: "image-outline", bg: colors.pinkLight, fg: colors.pink },
  Other: { icon: "file-outline", bg: "#E6EEFC", fg: colors.primary }
};

const memberTones = [
  { bg: colors.purpleLight, fg: colors.purple },
  { bg: "#DDF3EF", fg: colors.teal },
  { bg: "#E6EEFC", fg: colors.primary },
  { bg: colors.pinkLight, fg: colors.pink }
];

const filters: { id: "all" | Kind; label: string }[] = [
  { id: "all", label: "All" },
  { id: "Report", label: "Reports" },
  { id: "Lab", label: "Lab tests" },
  { id: "Prescription", label: "Prescriptions" },
  { id: "Discharge", label: "Discharge" },
  { id: "Bill", label: "Bills" },
  { id: "Photo", label: "Photos" }
];

const monthKey = (t: number | null) => {
  if (t === null) return "UNDATED";
  return new Date(t).toLocaleDateString("en-IN", { month: "long", year: "numeric" }).toUpperCase();
};
const shortDate = (t: number | null) => (t === null ? "" : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" }));

export function VaultScreen() {
  const open = useOpenRoute();
  const navigation = useNavigation<any>();
  const [person, setPerson] = useState<string | undefined>(undefined);
  const [filter, setFilter] = useState<"all" | Kind>("all");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");

  const overview = useVaultOverview();
  const members = overview.data?.members ?? [];
  const self = members.find((m) => m.isSelf);
  // Records are fetched per member: the Vault API returns one patient's records at a time.
  const patientId = person && person !== self?.id ? person : undefined;
  const records = useVaultRecords(patientId);
  const exportZip = useMutation({
    mutationFn: vaultService.exportZip,
    onSuccess: (saved) => { if (saved) Alert.alert("Vault archive exported"); },
    onError: (error) => Alert.alert("Could not export archive", getErrorMessage(error)),
  });
  const sources = [...new Set(records.data?.map((record) => record.source).filter(Boolean) ?? [])];
  const memberName = members.find((m) => m.id === (person ?? self?.id))?.name ?? "";

  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const list = (records.data ?? []).filter((r) =>
      (filter === "all" || r.type === filter) && (!source || r.source === source) &&
      (!query || [r.title, r.notes, ...r.tags].some((value) => value.toLowerCase().includes(query)))
    );
    const out: { month: string; items: VaultRecord[] }[] = [];
    list.forEach((r) => {
      const key = monthKey(r.createdAt);
      const g = out.find((x) => x.month === key);
      if (g) g.items.push(r);
      else out.push({ month: key, items: [r] });
    });
    return out;
  }, [records.data, filter, search, source]);

  const total = records.data?.length;
  const subtitle = [
    members.length > 1 ? `${members.length} members` : "",
    total !== undefined ? `${total} record${total === 1 ? "" : "s"}${memberName && members.length > 1 ? ` · ${memberName}` : ""}` : ""
  ].filter(Boolean).join(" · ");

  return (
    <Screen inTabs>
      <View style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Health Vault</Text>
          {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
        </View>
        {patientId === undefined && <RoundIconButton icon="plus" size={44} bg={colors.primary} fg={colors.white} bordered={false} onPress={() => open("VaultUpload")} label="Add record" />}
      </View>

      {members.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.peopleScroll} contentContainerStyle={styles.people}>
          {members.map((m, i) => {
            const on = m.id === (person ?? self?.id);
            const tone = memberTones[i % memberTones.length];
            return (
              <Pressable key={m.id} onPress={() => { setPerson(m.id); setSource(""); }} style={styles.person} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <View style={[styles.ring, on && styles.ringOn]}>
                  <Avatar letter={m.name.charAt(0).toUpperCase() || "?"} bg={tone.bg} fg={tone.fg} size={52} />
                </View>
                <Text style={[styles.personLabel, on && { color: colors.text }]} numberOfLines={1}>{m.isSelf ? "Me" : m.name.split(" ")[0]}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      <TextInput style={styles.search} value={search} onChangeText={setSearch} accessibilityLabel="Search Vault records" placeholder="Search titles, notes, and tags" placeholderTextColor={colors.placeholder} />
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
      {sources.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={{ gap: 8, paddingRight: 16 }}>
        {["", ...sources].map((value) => (
          <Pressable key={value} onPress={() => setSource(value)} style={[styles.chip, source === value && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: source === value }}>
            <Text style={[styles.chipText, source === value && { color: colors.white }]}>{value || "All sources"}</Text>
          </Pressable>
        ))}
      </ScrollView>}

      <DataState
        loading={records.isLoading}
        error={records.isError}
        onRetry={() => records.refetch()}
        empty={groups.length === 0}
        emptyMessage={(records.data?.length ?? 0) === 0 ? "No health records available yet." : "No records match this filter."}
      >
        {groups.map((g) => (
          <View key={g.month}>
            <Text style={styles.month}>{g.month}</Text>
            <Card divided>
              {g.items.map((r) => {
                const k = kindStyle[r.type];
                return (
                  <Pressable key={r.id} style={styles.row} onPress={() => navigation.navigate("VaultRecord", { id: r.id, patientId })} accessibilityRole="button">
                    <IconTile icon={k.icon} bg={k.bg} fg={k.fg} size={46} radius={14} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.rowTitle}>{r.title}</Text>
                      <Text style={styles.rowSub}>{[r.type === "Other" ? "" : r.type, shortDate(r.createdAt), r.source].filter(Boolean).join(" · ")}</Text>
                    </View>
                    <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
                  </Pressable>
                );
              })}
            </Card>
          </View>
        ))}
      </DataState>

      <Pressable onPress={() => open("Abha")} accessibilityRole="button" style={styles.abhaLink}>
        <Text style={styles.abhaLinkText}>ABHA and doctor access</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
      </Pressable>
      <Pressable onPress={() => open("VaultSharing")} accessibilityRole="button" style={styles.abhaLink}>
        <Text style={styles.abhaLinkText}>Sharing, family and activity</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
      </Pressable>
      <Pressable onPress={() => open("VaultInsights", patientId ? { patientId } : undefined)} accessibilityRole="button" style={styles.abhaLink}>
        <Text style={styles.abhaLinkText}>Lab trends and emergency summary</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
      </Pressable>
      <Pressable onPress={() => exportZip.mutate(patientId)} disabled={exportZip.isPending} accessibilityRole="button" style={styles.abhaLink}>
        <Text style={styles.abhaLinkText}>{exportZip.isPending ? "Exporting Vault archive…" : "Export ZIP"}</Text>
        <MaterialCommunityIcons name="download-outline" size={20} color={colors.primary} />
      </Pressable>
      <Pressable onPress={() => open("Plans")} accessibilityRole="button" style={styles.abhaLink}>
        <Text style={styles.abhaLinkText}>Vault plans</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
      </Pressable>
      <Pressable onPress={() => open("Privacy")} accessibilityRole="button" style={styles.abhaLink}>
        <Text style={styles.abhaLinkText}>Storage and ABHA consents</Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.primary} />
      </Pressable>
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { marginTop: 14, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, color: colors.text, padding: 12 },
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
  month: { fontSize: 12.5, fontWeight: "700", letterSpacing: 0.4, color: colors.muted, marginTop: 22, marginBottom: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  rowTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  rowSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  abhaLink: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, marginTop: 24 },
  abhaLinkText: { fontSize: 14.5, fontWeight: "700", color: colors.primary },
  empty: { textAlign: "center", color: colors.muted, marginTop: 40, fontSize: 14 }
});
