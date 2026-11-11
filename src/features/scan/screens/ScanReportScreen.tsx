import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Avatar, Card, IconTile, PageHeader, Pill, PrimaryButton, RoundIconButton, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";

type Tab = "simple" | "full";

export function ScanReportScreen() {
  const open = useOpenRoute();
  const [tab, setTab] = useState<Tab>("simple");

  return (
    <Screen
      footer={
        <View style={styles.footerRow}>
          <PrimaryButton variant="outline" icon="download-outline" label="PDF" style={{ flex: 1 }} height={54} onPress={() => Alert.alert("PDF", "The signed report will be saved as a PDF.")} />
          <PrimaryButton variant="soft" icon="folder-lock-outline" label="In Vault" style={{ flex: 1 }} height={54} onPress={() => open("Vault")} />
        </View>
      }
    >
      <PageHeader
        title="Scan report"
        subtitle="Chest X-ray · Ramesh, 66 · OS-20418"
        right={<RoundIconButton icon="share-variant-outline" size={44} onPress={() => Alert.alert("Share", "Secure sharing is not connected in this prototype.")} label="Share" />}
      />

      <View style={styles.segment}>
        {([["simple", "Simple summary"], ["full", "Full report"]] as [Tab, string][]).map(([id, label]) => {
          const on = tab === id;
          return (
            <Pressable key={id} onPress={() => setTab(id)} style={[styles.segItem, on && styles.segOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
              <Text style={[styles.segText, on && styles.segTextOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.xray}>
        <MaterialCommunityIcons name="lungs" size={64} color="rgba(255,255,255,0.18)" />
        <View style={styles.xrayTag}><Text style={styles.xrayTagText}>Chest X-ray · PA view</Text></View>
      </View>

      <SectionLabel style={{ marginTop: 18 }}>What we found</SectionLabel>
      {tab === "simple" ? (
        <Card style={styles.found}>
          <Pill label="Needs attention" bg={colors.dangerLight} color={colors.danger} size={13} />
          <Text style={styles.foundText}>
            A <Text style={styles.bold}>patch in the right lung</Text> that can be seen with <Text style={styles.bold}>infection (pneumonia)</Text>. Heart size looks normal.
          </Text>
          <Text style={styles.hindi}>हिंदी: दाएँ फेफड़े में एक धब्बा है जो संक्रमण में दिखता है। डॉक्टर से आज ही मिलें।</Text>
        </Card>
      ) : (
        <Card style={styles.found}>
          <Text style={styles.fullHead}>Findings</Text>
          <Text style={styles.fullText}>A patchy opacity is seen in the right lung, in keeping with an infective process. The cardiac silhouette is normal in size.</Text>
          <Text style={[styles.fullHead, { marginTop: 12 }]}>Impression</Text>
          <Text style={styles.fullText}>Right lung consolidation — likely pneumonia. Clinical correlation and a doctor review today are advised.</Text>
        </Card>
      )}

      <SectionLabel>What to do next</SectionLabel>
      <Card divided>
        <View style={styles.next}>
          <IconTile icon="stethoscope" bg="#E1F5EA" fg={colors.success} size={46} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={styles.nextTitle}>Show this to a chest doctor</Text>
            <Text style={styles.nextSub}>Pulmonology / general physician</Text>
          </View>
        </View>
        <Pressable style={styles.next} onPress={() => open("BookRekha")} accessibilityRole="button">
          <IconTile icon="account-multiple-outline" bg="#DDF3EF" fg={colors.teal} size={46} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={styles.nextTitle}>Book Rekha for the visit</Text>
            <Text style={styles.nextSub}>AIIMS / Safdarjung · tomorrow</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </Pressable>
      </Card>

      <Card style={styles.doctor}>
        <Avatar letter="SV" bg="#E6EEFC" fg={colors.primary} size={50} />
        <View style={{ flex: 1 }}>
          <Text style={styles.docName}>Dr. S. Verma, MD Radiology</Text>
          <Text style={styles.docSub}>Reg. DMC/R/14xxx · signed 21 Oct, 7:40 AM</Text>
        </View>
        <MaterialCommunityIcons name="shield-check-outline" size={28} color={colors.success} />
      </Card>

      <Text style={styles.disclaimer}>AI-assisted, reviewed and signed by the radiologist. This is a second opinion, not a treatment plan.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  footerRow: { flexDirection: "row", gap: 10 },
  segment: { flexDirection: "row", backgroundColor: "#E7ECF5", borderRadius: 14, padding: 4 },
  segItem: { flex: 1, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  segOn: { backgroundColor: colors.surface, shadowColor: "#0F2257", shadowOpacity: 0.08, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  segText: { fontSize: 14.5, fontWeight: "600", color: colors.muted },
  segTextOn: { color: colors.text, fontWeight: "700" },
  xray: { height: 190, borderRadius: 20, backgroundColor: "#06080C", marginTop: 14, alignItems: "center", justifyContent: "center" },
  xrayTag: { position: "absolute", left: 12, bottom: 12, backgroundColor: "rgba(255,255,255,0.14)", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  xrayTagText: { fontSize: 11.5, fontWeight: "700", color: "rgba(255,255,255,0.85)" },
  found: { padding: 16, gap: 12 },
  foundText: { fontSize: 18, lineHeight: 27, color: colors.text },
  bold: { fontWeight: "800" },
  hindi: { fontSize: 14.5, lineHeight: 22, color: colors.slate },
  fullHead: { fontSize: 15, fontWeight: "800", color: colors.text },
  fullText: { fontSize: 14.5, lineHeight: 22, color: colors.slate },
  next: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  nextTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  nextSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  doctor: { flexDirection: "row", alignItems: "center", gap: 14, padding: 14, marginTop: 16 },
  docName: { fontSize: 16, fontWeight: "800", color: colors.text },
  docSub: { fontSize: 12.5, lineHeight: 18, color: colors.muted, marginTop: 3 },
  disclaimer: { fontSize: 13, lineHeight: 19, color: colors.muted, marginTop: 14 }
});
