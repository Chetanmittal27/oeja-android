import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Avatar, Card, PageHeader, Pill, PrimaryButton, Screen, SectionLabel, Toggle } from "@/components/ui";
import { colors } from "@/theme/colors";
import { AddFamilyMemberSheet } from "@/features/profile/components/AddFamilyMemberSheet";
import { useFamilyStore, type FamilyStatus } from "@/features/profile/store/familyStore";

const statusStyle: Record<FamilyStatus, { bg: string; fg: string }> = {
  Owner: { bg: "#E6EEFC", fg: colors.primary },
  Managed: { bg: "#EDF0F6", fg: colors.slate },
  "Can book": { bg: colors.successLight, fg: colors.success },
  "Parent consent": { bg: colors.amberBg, fg: colors.warning }
};

const permissionLabels = ["Book Rekha & scans for me", "See my records", "Get SOS & missed-dose alerts", "Pay with my plan"] as const;
type Perms = Record<(typeof permissionLabels)[number], boolean>;
const defaultPerms = (): Perms => ({
  "Book Rekha & scans for me": true,
  "See my records": true,
  "Get SOS & missed-dose alerts": true,
  "Pay with my plan": false
});

export function FamilyScreen() {
  const members = useFamilyStore((s) => s.members);
  const [selectedId, setSelectedId] = useState("ankit");
  const [adding, setAdding] = useState(false);
  const [perms, setPerms] = useState<Record<string, Perms>>({ ankit: defaultPerms() });
  const selected = members.find((m) => m.id === selectedId) ?? members[2];
  const current = perms[selectedId] ?? defaultPerms();

  const subline = (m: (typeof members)[number]) => {
    if (m.id === "sunita") return `${m.age} · ${m.oejaId}`;
    if (m.status === "Managed") return `${m.relation} · ${m.age} · managed by you`;
    if (m.minor) return `${m.relation} · ${m.age} · minor`;
    return `${m.relation} · ${m.age}${m.city ? ` · ${m.city}` : ""}`;
  };

  return (
    <Screen
      footer={
        <PrimaryButton
          variant="outline"
          icon="plus"
          label="Add family member"
          height={54}
          onPress={() => setAdding(true)}
        />
      }
    >
      <PageHeader title="Family" subtitle="Each member has their own Oeja ID" />

      <Card divided>
        {members.map((m) => (
          <Pressable key={m.id} style={styles.member} onPress={() => m.id !== "sunita" && setSelectedId(m.id)} accessibilityRole="button">
            <Avatar letter={m.initials} bg={m.tint.bg} fg={m.tint.fg} size={46} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{m.name}{m.id === "sunita" ? " (you)" : ""}</Text>
              <Text style={styles.sub}>{subline(m)}</Text>
            </View>
            <Pill label={m.status} bg={statusStyle[m.status].bg} color={statusStyle[m.status].fg} />
          </Pressable>
        ))}
      </Card>

      <SectionLabel>{selected.name.split(" ")[0]} can…</SectionLabel>
      <Card divided>
        {permissionLabels.map((label) => (
          <View key={label} style={styles.permRow}>
            <Text style={styles.permText}>{label}</Text>
            <Toggle
              value={current[label]}
              label={label}
              onChange={(v) => setPerms((p) => ({ ...p, [selectedId]: { ...current, [label]: v } }))}
            />
          </View>
        ))}
      </Card>

      <AddFamilyMemberSheet visible={adding} onClose={() => setAdding(false)} onAdded={(m) => setSelectedId(m.id)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  member: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  name: { fontSize: 16, fontWeight: "800", color: colors.text },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  permRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  permText: { flex: 1, fontSize: 15.5, fontWeight: "700", color: colors.text, paddingRight: 10 }
});
