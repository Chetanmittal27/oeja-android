import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card, PageHeader, PrimaryButton, RoundIconButton, Screen, SectionLabel, Sheet, type IconName } from "@/components/ui";
import { colors } from "@/theme/colors";

const values: { name: string; value: string; high?: boolean }[] = [
  { name: "Total cholesterol", value: "232 mg/dL", high: true },
  { name: "LDL", value: "148 mg/dL", high: true },
  { name: "HDL", value: "44 mg/dL" },
  { name: "Triglycerides", value: "160 mg/dL" }
];

const expiries = ["24 hours", "7 days", "30 days"] as const;
const channels: { icon: IconName; label: string; bg: string; fg: string }[] = [
  { icon: "message-text-outline", label: "WhatsApp", bg: "#E1F5EA", fg: colors.success },
  { icon: "link-variant", label: "Copy link", bg: "#E6EEFC", fg: colors.primary },
  { icon: "card-account-details-outline", label: "Via ABHA", bg: colors.orangeLight, fg: colors.orange },
  { icon: "qrcode", label: "QR code", bg: "#ECEBFB", fg: colors.indigo }
];

export function VaultRecordScreen() {
  const [sheet, setSheet] = useState(false);
  const [expiry, setExpiry] = useState<(typeof expiries)[number]>("7 days");

  return (
    <Screen
      footer={
        <View style={styles.footerRow}>
          <PrimaryButton variant="outline" icon="download-outline" label="Download" style={{ flex: 1 }} height={54} onPress={() => Alert.alert("Download", "lipid_profile.pdf will be saved.")} />
          <PrimaryButton icon="share-variant-outline" label="Share with doctor" style={{ flex: 1.15 }} height={54} onPress={() => setSheet(true)} />
        </View>
      }
    >
      <PageHeader title="Lipid profile" subtitle="Ramesh · 12 Oct 2026" right={<RoundIconButton icon="share-variant-outline" size={44} onPress={() => setSheet(true)} label="Share" />} />

      <Card style={styles.preview}>
        {[...Array(8)].map((_, i) => (
          <View key={i} style={[styles.line, { top: 22 + i * 23 }]} />
        ))}
        <MaterialCommunityIcons name="file-document-outline" size={36} color={colors.muted} />
        <Text style={styles.fileName}>lipid_profile.pdf · 2 pages</Text>
      </Card>

      <SectionLabel>Key values</SectionLabel>
      <Card style={{ paddingHorizontal: 16 }}>
        {values.map((v, i) => (
          <View key={v.name} style={[styles.kv, i > 0 && styles.kvDivider]}>
            <Text style={styles.kvName}>{v.name}</Text>
            <Text style={[styles.kvVal, v.high && { color: colors.warning }]}>
              {v.value}{v.high ? " ▲" : ""}
            </Text>
          </View>
        ))}
      </Card>
      <Text style={styles.caption}>Values read from the PDF. Always check with the original report.</Text>

      <SectionLabel style={{ marginTop: 14 }}>Details</SectionLabel>
      <Card style={{ paddingHorizontal: 16 }}>
        {[
          ["Source", "Dr Lal PathLabs"],
          ["Added by", "Ankit (son)"],
          ["In ABHA", "Linked ✓"],
          ["Who can see", "Ramesh, Sunita, Ankit"]
        ].map(([k, v], i) => (
          <View key={k} style={[styles.kv, i > 0 && styles.kvDivider]}>
            <Text style={styles.detailKey}>{k}</Text>
            <Text style={[styles.detailVal, k === "In ABHA" && { color: colors.success }]}>{v}</Text>
          </View>
        ))}
      </Card>

      <Sheet visible={sheet} onClose={() => setSheet(false)}>
        <Text style={styles.sheetTitle}>Share securely</Text>
        <Text style={styles.sheetSub}>Link opens after OTP, expires automatically</Text>
        <Text style={styles.sheetLabel}>Link expires in</Text>
        <View style={styles.expiry}>
          {expiries.map((e) => {
            const on = e === expiry;
            return (
              <Pressable key={e} onPress={() => setExpiry(e)} style={[styles.exp, on && styles.expOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                <Text style={[styles.expText, on && { color: "#fff" }]}>{e}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.channels}>
          {channels.map((c) => (
            <Pressable
              key={c.label}
              style={styles.channel}
              accessibilityRole="button"
              onPress={() => {
                setSheet(false);
                Alert.alert(c.label, `Secure link (expires in ${expiry}) is not connected in this prototype.`);
              }}
            >
              <View style={[styles.channelIcon, { backgroundColor: c.bg }]}>
                <MaterialCommunityIcons name={c.icon} size={26} color={c.fg} />
              </View>
              <Text style={styles.channelText}>{c.label}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable style={styles.cancel} onPress={() => setSheet(false)} accessibilityRole="button">
          <Text style={styles.cancelText}>Cancel</Text>
        </Pressable>
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footerRow: { flexDirection: "row", gap: 10 },
  preview: { height: 190, alignItems: "center", justifyContent: "center", overflow: "hidden", gap: 8 },
  line: { position: "absolute", left: 0, right: 0, height: 1, backgroundColor: "#EEF1F7" },
  fileName: { fontSize: 14, color: colors.muted },
  kv: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14 },
  kvDivider: { borderTopWidth: 1, borderTopColor: colors.line, borderStyle: "dashed" },
  kvName: { fontSize: 15.5, color: colors.slate },
  kvVal: { fontSize: 15.5, fontWeight: "800", color: colors.text },
  caption: { fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 10 },
  detailKey: { fontSize: 15.5, color: colors.slate },
  detailVal: { fontSize: 15.5, fontWeight: "800", color: colors.text },
  sheetTitle: { fontSize: 22, fontWeight: "800", color: colors.text },
  sheetSub: { fontSize: 14.5, color: colors.muted, marginTop: 4 },
  sheetLabel: { fontSize: 14, fontWeight: "700", color: colors.slate, marginTop: 18, marginBottom: 10 },
  expiry: { flexDirection: "row", gap: 8 },
  exp: { height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  expOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  expText: { fontSize: 14.5, fontWeight: "700", color: colors.slate },
  channels: { flexDirection: "row", justifyContent: "space-between", marginTop: 22 },
  channel: { alignItems: "center", gap: 8, width: 78 },
  channelIcon: { width: 56, height: 56, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  channelText: { fontSize: 13.5, fontWeight: "600", color: colors.text },
  cancel: { height: 54, borderRadius: 16, backgroundColor: "#E7EFFC", alignItems: "center", justifyContent: "center", marginTop: 22 },
  cancelText: { fontSize: 16, fontWeight: "800", color: colors.primary }
});
