import React from "react";
import { ActivityIndicator, Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { PageHeader } from "@/components/ui";
import { useEmergencyCard } from "@/features/care/hooks/careHooks";
import { colors } from "@/theme/colors";

export function SOSScreen() {
  const card = useEmergencyCard();
  const c = card.data;
  const call = (phone: string) => Linking.openURL(`tel:${phone.replace(/[^\d+]/g, "")}`).catch(() => Alert.alert("Call", "Calling is not available on this device."));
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

        <View style={styles.pair}>
          {c?.contact?.phone ? (
            <Pressable style={styles.tile} onPress={() => call(c.contact!.phone)} accessibilityRole="button">
              <MaterialCommunityIcons name="phone-outline" size={26} color={colors.dangerDark} />
              <Text style={styles.tileTitle}>Call {c.contact.name.split(" ")[0] || "contact"}</Text>
              {c.contact.relationship ? <Text style={styles.tileSub}>{c.contact.relationship}</Text> : null}
            </Pressable>
          ) : null}
        </View>

        <View style={styles.medical}>
          <Text style={styles.medTitle}>Medical card</Text>
          {card.isLoading ? (
            <ActivityIndicator color={colors.dangerDark} />
          ) : card.isError ? (
            <Pressable onPress={() => card.refetch()} accessibilityRole="button">
              <Text style={styles.medLine}>We could not load your medical card. Tap to try again.</Text>
            </Pressable>
          ) : (
            <>
              <Text style={styles.medLine}>Blood group <Text style={styles.bold}>{c?.bloodGroup || "Not recorded"}</Text></Text>
              <Text style={styles.medLine}>Medicines <Text style={styles.bold}>{c?.medications.length ? c.medications.join(", ") : "None recorded"}</Text></Text>
              <Text style={styles.medLine}>Allergies <Text style={styles.bold}>{c?.allergies.length ? c.allergies.join(", ") : "None recorded"}</Text></Text>
              {!c?.contact ? <Text style={styles.medLine}>Emergency contact <Text style={styles.bold}>Not recorded</Text></Text> : null}
            </>
          )}
        </View>

        <Text style={styles.note}>Nearby volunteer alerts need your location, which this app does not use yet. In an emergency, call 112.</Text>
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
  note: { fontSize: 12.5, lineHeight: 18, color: "rgba(255,255,255,0.88)", textAlign: "center", marginTop: 16 },
  bold: { fontWeight: "800" }
});
