import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import { ScrollView } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Card, Chevron, ListRow, Timeline, type Step } from "@/components/kit/Parts";
import { TopBar } from "@/components/kit/ScreenFrame";
import { TabBarView } from "@/components/kit/TabBar";
import { ui } from "@/theme/ui";

const steps: Step[] = [
  { title: "Files received", sub: "3 files · 412 MB · 10:12 AM", state: "done" },
  { title: "Quality check passed", sub: "Personal details removed", state: "done" },
  { title: "AI pre-read done", sub: "Draft ready for radiologist", state: "done" },
  { title: "Radiologist reading", sub: "Dr. S. Verma, MD · since 2:05 PM", state: "active", activeIcon: "eye-outline" },
  { title: "Report signed & delivered", sub: "App + WhatsApp + ABHA", state: "todo" }
];

function Ring({ pct }: { pct: number }) {
  // Simple ring made from a bordered circle plus an arc cap; avoids adding react-native-svg.
  return (
    <View style={styles.ring}>
      <View style={[styles.ringArc, { transform: [{ rotate: `${(pct / 100) * 360 - 135}deg` }] }]} />
      <Text style={styles.ringText}>{pct}%</Text>
    </View>
  );
}

export function ScanStatusScreen() {
  const navigation = useNavigation<any>();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: ui.bg }} edges={["top", "left", "right"]}>
      <TopBar title="Case OS-20431" subtitle="CT Abdomen · Sunita" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={["#2A5CB8", "#3C78D0"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.eta}>
          <Ring pct={75} />
          <View style={{ flex: 1 }}>
            <Text style={styles.etaLabel}>EXPECTED BY</Text>
            <Text style={styles.etaTime}>Today, 6:30 PM</Text>
            <Text style={styles.etaNote}>We'll notify you. No need to wait here.</Text>
          </View>
        </LinearGradient>

        <Card style={{ marginTop: 14, padding: 16, paddingBottom: 2 }}>
          <Timeline steps={steps} />
        </Card>

        <Card style={{ marginTop: 14 }}>
          <ListRow first icon="stethoscope" tone="green" title="Talk to a doctor after the report" sub="₹50 for 5 min · explained in Hindi" onPress={() => navigation.navigate("Symptoms")} trailing={<Chevron />} />
          <ListRow icon="help-circle-outline" tone="blue" title="Need help?" sub="Chat with Oeja support" onPress={() => Alert.alert("Demo", "Support chat is not connected in demo mode.")} trailing={<Chevron />} />
        </Card>
      </ScrollView>
      <TabBarView active="ScanHome" onPress={(name) => (name === "Rekha" ? navigation.navigate("BookRekha") : navigation.navigate("MainTabs", { screen: name }))} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  eta: { borderRadius: 20, padding: 18, flexDirection: "row", alignItems: "center", gap: 16 },
  ring: { width: 64, height: 64, borderRadius: 32, borderWidth: 5, borderColor: "rgba(255,255,255,0.28)", alignItems: "center", justifyContent: "center" },
  ringArc: { position: "absolute", width: 64, height: 64, borderRadius: 32, marginLeft: -5, marginTop: -5, borderWidth: 5, borderColor: "transparent", borderTopColor: "#fff", borderLeftColor: "#fff", borderRightColor: "#fff" },
  ringText: { color: "#fff", fontSize: 16, fontWeight: "800" },
  etaLabel: { color: "#CFE0FB", fontSize: 13, fontWeight: "800", letterSpacing: 0.4 },
  etaTime: { color: "#fff", fontSize: 26, fontWeight: "800", letterSpacing: -0.4, marginTop: 1 },
  etaNote: { color: "#E1ECFC", fontSize: 14, marginTop: 4 }
});
