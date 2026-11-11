import React from "react";
import { Alert, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Card, Pill, SectionTitle, Timeline, type Step } from "@/components/kit/Parts";
import { OutlineButton, Screen, SquareButton, TopBar } from "@/components/kit/ScreenFrame";
import { demoRekhaBooking as h } from "@/features/rekha/services/rekhaService";
import { ui } from "@/theme/ui";

const steps: Step[] = [
  { title: "Met at Gate 2", sub: "8:02 AM · code verified", state: "done" },
  { title: "OPD card made", sub: "8:20 AM · token C-118", state: "done" },
  { title: "Waiting for doctor", sub: "~14 patients ahead · est. 10:15 AM", state: "active" },
  { title: "Tests & pharmacy", sub: "If doctor advises", state: "todo" },
  { title: "Drop at gate / cab", sub: "Visit closes, summary sent", state: "todo" }
];

export function RekhaTrackingScreen() {
  const navigation = useNavigation<any>();
  return (
    <Screen
      header={
        <TopBar
          title="Live visit"
          subtitle={`Booking #${h.bookingId}`}
          right={<SquareButton icon="alert-outline" color={ui.red} onPress={() => navigation.navigate("SOS")} label="Emergency" />}
        />
      }
      footer={<OutlineButton title="End visit & rate" onPress={() => navigation.navigate("RekhaRating")} />}
    >
      <View style={styles.map}>
        <View style={[styles.road, { left: "36%", top: 0, bottom: 0, width: 24, backgroundColor: "#fff" }]} />
        <View style={[styles.road, { top: "40%", left: 0, right: 0, height: 24, backgroundColor: "#fff" }]} />
        <View style={styles.diag} />
        <View style={styles.live}><View style={styles.liveDot} /><Text style={styles.liveText}>LIVE</Text></View>
        <View style={styles.halo}><View style={styles.pin} /></View>
        <View style={styles.label}>
          <MaterialCommunityIcons name="hospital-building" size={16} color="#C0392B" />
          <Text style={styles.labelText}>AIIMS Gate 2</Text>
        </View>
      </View>

      <Card style={styles.helper}>
        <View style={styles.helperTop}>
          <View style={styles.av}><Text style={styles.avText}>P</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.helperName}>{h.helperName}</Text>
            <Text style={styles.helperMeta}>★ {h.rating} · {h.visits} visits · {h.languages}</Text>
            <Pill label="✓ Police verified" tone="green" style={{ marginTop: 6 }} />
          </View>
        </View>
        <View style={styles.actions}>
          <Pressable style={styles.act} onPress={() => Linking.openURL("tel:112").catch(() => Alert.alert("Demo", "Calling is not connected in demo mode."))} accessibilityRole="button">
            <MaterialCommunityIcons name="phone-outline" size={22} color={ui.primary} />
            <Text style={styles.actText}>Call</Text>
          </Pressable>
          <Pressable style={styles.act} onPress={() => Alert.alert("Demo", "Chat is not connected in demo mode.")} accessibilityRole="button">
            <MaterialCommunityIcons name="message-text-outline" size={22} color={ui.primary} />
            <Text style={styles.actText}>Chat</Text>
          </Pressable>
        </View>
        <View style={styles.code}>
          <Text style={styles.codeLabel}>Share this code when you meet</Text>
          <Text style={styles.codeNum} numberOfLines={1}>{h.code.split("").join(" ")}</Text>
        </View>
      </Card>

      <SectionTitle>Visit progress</SectionTitle>
      <Card style={{ padding: 16, paddingBottom: 4 }}>
        <Timeline steps={steps} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  map: { height: 165, borderRadius: 18, backgroundColor: "#E7EDF7", overflow: "hidden" },
  road: { position: "absolute" },
  diag: { position: "absolute", right: "22%", top: -20, width: 12, height: 240, backgroundColor: "#fff", transform: [{ rotate: "12deg" }] },
  live: { position: "absolute", top: 8, left: 12, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: ui.green, borderRadius: 14, paddingHorizontal: 11, paddingVertical: 5 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#fff" },
  liveText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  halo: { position: "absolute", left: "34%", top: "28%", width: 34, height: 34, borderRadius: 17, backgroundColor: "#C9D9F2", alignItems: "center", justifyContent: "center" },
  pin: { width: 18, height: 18, borderRadius: 9, backgroundColor: ui.primary, borderWidth: 3, borderColor: "#fff" },
  label: { position: "absolute", left: "44%", top: "52%", flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  labelText: { fontSize: 14, fontWeight: "700", color: ui.text },
  helper: { marginTop: 14, padding: 14 },
  helperTop: { flexDirection: "row", gap: 14, alignItems: "center" },
  av: { width: 60, height: 60, borderRadius: 30, backgroundColor: "#DDF3F0", alignItems: "center", justifyContent: "center" },
  avText: { fontSize: 26, fontWeight: "800", color: "#12948E" },
  helperName: { fontSize: 20, fontWeight: "800", color: ui.text },
  helperMeta: { fontSize: 13, color: ui.muted, marginTop: 2 },
  actions: { flexDirection: "row", gap: 12, marginTop: 14 },
  act: { flex: 1, height: 46, borderRadius: 14, backgroundColor: ui.primaryTint, flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center" },
  actText: { fontSize: 16, fontWeight: "800", color: ui.primary },
  code: { marginTop: 12, backgroundColor: "#FFF3DB", borderRadius: 14, paddingHorizontal: 16, height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  codeLabel: { flexShrink: 1, fontSize: 13.5, color: "#8A5A0B" },
  codeNum: { fontSize: 24, fontWeight: "800", color: "#8A5A0B", letterSpacing: 2, marginLeft: 8 }
});
