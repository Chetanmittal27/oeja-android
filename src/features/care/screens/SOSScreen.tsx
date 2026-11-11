import React from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "@/components/ui";
import { colors } from "@/theme/colors";

export function SOSScreen() {
  const call112 = () => Linking.openURL("tel:112").catch(() => Alert.alert("Call 112", "Calling is not available on this device."));

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right", "bottom"]}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <PageHeader title="Emergency" leading="close" light />

        <View style={styles.sosWrap}>
          <View style={styles.halo}>
            <View style={styles.ring}>
              <Pressable style={styles.sos} onPress={call112} accessibilityRole="button" accessibilityLabel="Call 112 ambulance or police">
                <Text style={styles.sosText}>112</Text>
              </Pressable>
            </View>
          </View>
          <Text style={styles.tap}>Tap to call ambulance / police</Text>
        </View>

        <View style={styles.loc}>
          <MaterialCommunityIcons name="map-marker-outline" size={24} color="#fff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.locTitle}>Live location shared</Text>
            <Text style={styles.locSub}>With Ankit and Ramesh · B-14, Safdarjung Enclave</Text>
          </View>
        </View>

        <View style={styles.pair}>
          <Pressable style={styles.tile} onPress={() => Alert.alert("Call Ankit", "Calling is not connected in this prototype.")} accessibilityRole="button">
            <MaterialCommunityIcons name="phone-outline" size={26} color={colors.dangerDark} />
            <Text style={styles.tileTitle}>Call Ankit</Text>
            <Text style={styles.tileSub}>Son</Text>
          </Pressable>
          <Pressable style={styles.tile} onPress={() => Alert.alert("Nearest ER", "Safdarjung · 2.1 km")} accessibilityRole="button">
            <MaterialCommunityIcons name="hospital-box-outline" size={26} color={colors.dangerDark} />
            <Text style={styles.tileTitle}>Nearest ER</Text>
            <Text style={styles.tileSub}>Safdarjung · 2.1 km</Text>
          </Pressable>
        </View>

        <View style={styles.medical}>
          <Text style={styles.medTitle}>
            Medical card<Text style={styles.medNote}> · shown on lock screen</Text>
          </Text>
          <Text style={styles.medLine}>🩸 Blood group <Text style={styles.bold}>B+</Text></Text>
          <Text style={styles.medLine}>💊 On <Text style={styles.bold}>Telma 40, Ecosprin 75</Text></Text>
          <Text style={styles.medLine}>⚠️ Allergy <Text style={styles.bold}>Penicillin</Text></Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.dangerDark },
  scroll: { paddingHorizontal: 16, paddingBottom: 24 },
  sosWrap: { alignItems: "center", marginTop: 22 },
  halo: { width: 172, height: 172, borderRadius: 86, backgroundColor: "rgba(255,255,255,0.13)", alignItems: "center", justifyContent: "center" },
  ring: { width: 150, height: 150, borderRadius: 75, backgroundColor: "rgba(255,255,255,0.22)", alignItems: "center", justifyContent: "center" },
  sos: { width: 132, height: 132, borderRadius: 66, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" },
  sosText: { fontSize: 42, fontWeight: "900", color: colors.dangerDark },
  tap: { fontSize: 15, color: "rgba(255,255,255,0.92)", marginTop: 18 },
  loc: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "rgba(255,255,255,0.15)", borderRadius: 16, padding: 14, marginTop: 24 },
  locTitle: { fontSize: 15, fontWeight: "800", color: "#fff" },
  locSub: { fontSize: 12.5, color: "rgba(255,255,255,0.88)", marginTop: 3 },
  pair: { flexDirection: "row", gap: 10, marginTop: 12 },
  tile: { flex: 1, backgroundColor: "#fff", borderRadius: 18, alignItems: "center", paddingVertical: 16, gap: 4 },
  tileTitle: { fontSize: 16, fontWeight: "800", color: colors.text, marginTop: 4 },
  tileSub: { fontSize: 12.5, color: colors.muted },
  medical: { backgroundColor: "#fff", borderRadius: 18, padding: 16, marginTop: 12, gap: 8 },
  medTitle: { fontSize: 17, fontWeight: "800", color: colors.text },
  medNote: { fontSize: 12.5, fontWeight: "400", color: colors.muted },
  medLine: { fontSize: 15, color: colors.text },
  bold: { fontWeight: "800" }
});
