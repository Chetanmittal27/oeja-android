import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Card, IconTile, PageHeader, Pill, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { colors } from "@/theme/colors";

export function AbhaScreen() {
  const [request, setRequest] = useState(true);
  const [permission, setPermission] = useState(true);

  return (
    <Screen>
      <PageHeader title="ABHA" subtitle="Ayushman Bharat Health Account" />

      <LinearGradient colors={["#C85A1B", "#E98A3C"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.cardTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardLabel}>ABHA ADDRESS</Text>
            <Text style={styles.address}>ramesh.sharma@abdm</Text>
          </View>
          <MaterialCommunityIcons name="qrcode" size={34} color="#fff" />
        </View>
        <Text style={[styles.cardLabel, { marginTop: 14 }]}>ABHA NUMBER</Text>
        <Text style={styles.number}>91-4821-XXXX-7730</Text>
        <View style={styles.chips}>
          <View style={styles.chip}><Text style={styles.chipText}>✓ Linked to Oeja</Text></View>
          <View style={styles.chip}><Text style={styles.chipText}>Ramesh ▾</Text></View>
        </View>
      </LinearGradient>

      {request ? (
        <>
          <View style={styles.reqHead}>
            <SectionLabel style={{ marginTop: 0, marginBottom: 0 }}>Requests waiting for you</SectionLabel>
            <View style={styles.count}><Text style={styles.countText}>1</Text></View>
          </View>
          <Card style={{ padding: 14 }}>
            <View style={styles.reqTop}>
              <IconTile icon="hospital-building" bg={colors.purpleLight} fg={colors.purple} size={46} radius={14} />
              <View style={{ flex: 1 }}>
                <Text style={styles.reqTitle}>Max Hospital, Saket</Text>
                <Text style={styles.reqSub}>Dr R. Kapoor · wants to view</Text>
              </View>
            </View>
            <View style={styles.scope}>
              <Text style={styles.scopeLine}>📄 Lab reports, X-ray</Text>
              <Text style={styles.scopeLine}>📅 Records from <Text style={styles.bold}>Jan 2025 – Oct 2026</Text></Text>
              <Text style={styles.scopeLine}>⏱ Access for <Text style={styles.bold}>7 days</Text></Text>
            </View>
            <View style={styles.reqBtns}>
              <PrimaryButton variant="outline" label="Deny" style={{ flex: 1 }} onPress={() => setRequest(false)} />
              <PrimaryButton
                variant="green"
                label="Allow"
                style={{ flex: 1 }}
                onPress={() => {
                  setRequest(false);
                  Alert.alert("Access allowed", "Max Hospital can view the selected records for 7 days.");
                }}
              />
            </View>
          </Card>
        </>
      ) : null}

      <SectionLabel>Records in ABHA</SectionLabel>
      <Card divided>
        <View style={styles.row}>
          <IconTile icon="hospital-building" bg={colors.orangeLight} fg={colors.orange} size={46} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Safdarjung Hospital</Text>
            <Text style={styles.rowSub}>5 records · discharge, labs</Text>
          </View>
          <Pressable onPress={() => Alert.alert("Import", "5 records will be copied to your Vault.")} accessibilityRole="button">
            <Pill label="Import" bg="#FFF0C9" color="#B87A00" size={13} />
          </Pressable>
        </View>
        <View style={styles.row}>
          <IconTile icon="line-scan" bg="#E6EEFC" fg={colors.primary} size={46} radius={14} />
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Oeja (this app)</Text>
            <Text style={styles.rowSub}>3 records shared to ABHA</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={22} color={colors.muted} />
        </View>
      </Card>

      {permission ? (
        <>
          <SectionLabel>Active permissions</SectionLabel>
          <Card>
            <View style={styles.row}>
              <IconTile icon="stethoscope" bg="#E1F5EA" fg={colors.success} size={46} radius={14} />
              <View style={{ flex: 1 }}>
                <Text style={styles.rowTitle}>AIIMS Cardiology</Text>
                <Text style={styles.rowSub}>All records · ends 28 Oct</Text>
              </View>
              <Pressable
                onPress={() =>
                  Alert.alert("Revoke access", "AIIMS Cardiology will no longer see your records.", [
                    { text: "Cancel", style: "cancel" },
                    { text: "Revoke", style: "destructive", onPress: () => setPermission(false) }
                  ])
                }
                accessibilityRole="button"
              >
                <Text style={styles.revoke}>Revoke</Text>
              </Pressable>
            </View>
          </Card>
        </>
      ) : null}

      <Text style={styles.foot}>Oeja keeps your records. ABHA only links them so other hospitals can see them with your OK.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 18 },
  cardTop: { flexDirection: "row", alignItems: "flex-start" },
  cardLabel: { fontSize: 12.5, fontWeight: "700", letterSpacing: 0.3, color: "rgba(255,255,255,0.85)" },
  address: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 4 },
  number: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 4, letterSpacing: 0.5 },
  chips: { flexDirection: "row", gap: 8, marginTop: 14 },
  chip: { backgroundColor: "rgba(255,255,255,0.22)", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { color: "#fff", fontSize: 13, fontWeight: "700" },
  reqHead: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 20, marginBottom: 10 },
  count: { width: 26, height: 26, borderRadius: 13, backgroundColor: "#FFF0C9", alignItems: "center", justifyContent: "center" },
  countText: { fontSize: 13, fontWeight: "800", color: "#B87A00" },
  reqTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  reqTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  reqSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  scope: { backgroundColor: "#F2F6FD", borderRadius: 14, padding: 14, marginTop: 14, gap: 6 },
  scopeLine: { fontSize: 15, color: colors.text },
  bold: { fontWeight: "800" },
  reqBtns: { flexDirection: "row", gap: 10, marginTop: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, paddingVertical: 14 },
  rowTitle: { fontSize: 16, fontWeight: "800", color: colors.text },
  rowSub: { fontSize: 12.5, color: colors.muted, marginTop: 3 },
  revoke: { fontSize: 15, fontWeight: "800", color: colors.danger },
  foot: { textAlign: "center", fontSize: 12.5, lineHeight: 19, color: colors.muted, marginTop: 18, paddingHorizontal: 8 }
});
