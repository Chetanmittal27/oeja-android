import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card, IconTile, PageHeader, Screen, SectionLabel, Toggle } from "@/components/ui";
import { colors } from "@/theme/colors";

export function PrivacyScreen() {
  const [vault, setVault] = useState(true);
  const [abha, setAbha] = useState(true);
  const [research, setResearch] = useState(false);
  const [whatsapp, setWhatsapp] = useState(true);

  const toggles = [
    { key: "vault", title: "Keep my scans in Vault", desc: "Turning off deletes your Vault copy after 30 days", value: vault, set: setVault },
    { key: "abha", title: "Share new reports to ABHA", desc: "Automatic after each scan", value: abha, set: setAbha },
    { key: "research", title: "De-identified research use", desc: "Stops future use. Studies already finished can't be undone.", value: research, set: setResearch },
    { key: "wa", title: "WhatsApp updates", desc: "Only status, never medical details", value: whatsapp, set: setWhatsapp }
  ];

  return (
    <Screen>
      <PageHeader title="Privacy & consents" />

      <Card divided>
        {toggles.map((t) => (
          <View key={t.key} style={styles.toggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{t.title}</Text>
              <Text style={styles.desc}>{t.desc}</Text>
            </View>
            <Toggle value={t.value} onChange={t.set} label={t.title} />
          </View>
        ))}
      </Card>

      <SectionLabel>Your data</SectionLabel>
      <Card divided>
        <Pressable style={styles.linkRow} onPress={() => Alert.alert("Consent history", "11 entries, each with time and version.")}>
          <IconTile icon="file-document-outline" bg="#E6EEFC" fg={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.linkTitle}>Consent history</Text>
            <Text style={styles.desc}>11 entries with time & version</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </Pressable>
        <Pressable style={styles.linkRow} onPress={() => Alert.alert("Download all my data", "A ZIP of your records and reports will be prepared.")}>
          <IconTile icon="download-outline" bg={colors.successLight} fg={colors.success} />
          <View style={{ flex: 1 }}>
            <Text style={styles.linkTitle}>Download all my data</Text>
            <Text style={styles.desc}>ZIP of records + reports</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </Pressable>
        <Pressable
          style={styles.linkRow}
          onPress={() =>
            Alert.alert("Delete my account", "This cannot be undone. The legal record is kept for 3 years, then erased.", [
              { text: "Cancel", style: "cancel" },
              { text: "Delete", style: "destructive" }
            ])
          }
        >
          <IconTile icon="trash-can-outline" bg={colors.dangerLight} fg={colors.danger} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.linkTitle, { color: colors.danger }]}>Delete my account</Text>
            <Text style={styles.desc}>Legal record kept 3 years, then erased</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </Pressable>
      </Card>

      <View style={styles.grievance}>
        <MaterialCommunityIcons name="help-circle-outline" size={22} color={colors.primary} />
        <Text style={styles.grievanceText}>Grievance officer: privacy@oeja.in · reply within 7 days.</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 15 },
  title: { fontSize: 15, fontWeight: "700", color: colors.text },
  desc: { fontSize: 12.5, lineHeight: 17, color: colors.muted, marginTop: 3 },
  linkRow: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 16, paddingVertical: 13 },
  linkTitle: { fontSize: 15, fontWeight: "700", color: colors.text },
  grievance: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#F0F4FC", borderRadius: 16, padding: 16, marginTop: 18 },
  grievanceText: { flex: 1, fontSize: 13, lineHeight: 19, color: colors.slate }
});
