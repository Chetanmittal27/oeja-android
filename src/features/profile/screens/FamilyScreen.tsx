import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Avatar, Card, DataState, PageHeader, Pill, PrimaryButton, Screen, SectionLabel, Toggle } from "@/components/ui";
import { colors } from "@/theme/colors";
import { AddFamilyMemberSheet } from "@/features/profile/components/AddFamilyMemberSheet";
import { useFamilyAccess, useFullProfile, useGrantAccess, useRevokeAccess, useSharedWithMe } from "@/features/profile/hooks/profileHooks";
import type { FamilyAccess } from "@/features/profile/services/profileService";

const initial = (name: string) => (name.trim()[0] ?? "?").toUpperCase();

const permissions = [
  { key: "canView", label: "See my records" },
  { key: "canBook", label: "Book Rekha & scans for me" },
  { key: "canTrack", label: "Track my visits" }
] as const;

export function FamilyScreen() {
  const profile = useFullProfile();
  const access = useFamilyAccess();
  const shared = useSharedWithMe();
  const grant = useGrantAccess();
  const revoke = useRevokeAccess();
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const granted = access.data ?? [];
  const selected = granted.find((a) => a.id === selectedId) ?? granted[0];
  const sharedWithMe = shared.data ?? [];
  const loading = access.isLoading || shared.isLoading;
  const error = access.isError && shared.isError;
  const empty = !access.isError && !shared.isError && granted.length === 0 && sharedWithMe.length === 0;

  const retry = () => { access.refetch(); shared.refetch(); };

  const setFlag = (a: FamilyAccess, key: (typeof permissions)[number]["key"], value: boolean) => {
    const flags = { canView: a.canView, canBook: a.canBook, canTrack: a.canTrack, [key]: value };
    if (!flags.canView && !flags.canBook && !flags.canTrack) {
      Alert.alert("Keep one permission", "To remove all access, use Revoke access.");
      return;
    }
    grant.mutate({ email: a.email, flags }, { onError: () => Alert.alert("Family", "Could not update this permission. Please try again.") });
  };

  const confirmRevoke = (a: FamilyAccess) =>
    Alert.alert("Revoke access", `${a.name} will no longer have access to your account.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Revoke", style: "destructive", onPress: () => revoke.mutate(a.id, { onError: () => Alert.alert("Family", "Could not revoke access. Please try again.") }) }
    ]);

  return (
    <Screen footer={<PrimaryButton variant="outline" icon="plus" label="Add family member" height={54} onPress={() => setAdding(true)} />}>
      <PageHeader title="Family" subtitle="People linked to your Oeja account" />

      {profile.data ? (
        <Card style={styles.self}>
          <Avatar letter={initial(profile.data.name)} bg={colors.purpleLight} fg={colors.purple} size={46} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{profile.data.name} (you)</Text>
            {profile.data.oejaId ? <Text style={styles.sub}>Oeja ID {profile.data.oejaId}</Text> : null}
          </View>
          <Pill label="Owner" bg="#E6EEFC" color={colors.primary} />
        </Card>
      ) : null}

      <DataState loading={loading} error={error} empty={empty} emptyMessage="No family members" onRetry={retry}>
        {granted.length > 0 ? (
          <>
            <SectionLabel>Can access my account</SectionLabel>
            <Card divided>
              {granted.map((a) => (
                <Pressable key={a.id} style={styles.member} onPress={() => setSelectedId(a.id)} accessibilityRole="button">
                  <Avatar letter={initial(a.name)} bg={colors.purpleLight} fg={colors.purple} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{a.name}</Text>
                    {a.email ? <Text style={styles.sub} numberOfLines={1}>{a.email}</Text> : null}
                  </View>
                  {selected?.id === a.id ? <Pill label="Selected" bg={colors.successLight} color={colors.success} /> : null}
                </Pressable>
              ))}
            </Card>

            {selected ? (
              <>
                <SectionLabel>{selected.name.split(" ")[0]} can…</SectionLabel>
                <Card divided>
                  {permissions.map((p) => (
                    <View key={p.key} style={styles.permRow}>
                      <Text style={styles.permText}>{p.label}</Text>
                      <Toggle value={selected[p.key]} label={p.label} onChange={(v) => setFlag(selected, p.key, v)} />
                    </View>
                  ))}
                </Card>
                <PrimaryButton variant="soft" label="Revoke access" style={{ marginTop: 12 }} onPress={() => confirmRevoke(selected)} />
              </>
            ) : null}
          </>
        ) : null}

        {sharedWithMe.length > 0 ? (
          <>
            <SectionLabel>Shared their records with me</SectionLabel>
            <Card divided>
              {sharedWithMe.map((m) => (
                <View key={m.id} style={styles.member}>
                  <Avatar letter={initial(m.name)} bg="#DDF3EF" fg={colors.teal} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name}>{m.name}</Text>
                    {m.email ? <Text style={styles.sub} numberOfLines={1}>{m.email}</Text> : null}
                  </View>
                </View>
              ))}
            </Card>
          </>
        ) : null}
      </DataState>

      <AddFamilyMemberSheet visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  self: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  member: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 14 },
  name: { fontSize: 16, fontWeight: "800", color: colors.text },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  permRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingVertical: 14 },
  permText: { flex: 1, fontSize: 15.5, fontWeight: "700", color: colors.text, paddingRight: 10 }
});
