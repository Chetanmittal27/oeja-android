import React, { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Card, Chip } from "@/components/kit/Parts";
import { OutlineButton, PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { ui } from "@/theme/ui";

const tags = ["On time", "Kind", "Fast queue", "Clear updates"];

export function RekhaRatingScreen() {
  const navigation = useNavigation<any>();
  const [stars, setStars] = useState(4);
  const [picked, setPicked] = useState<string[]>(["On time", "Kind"]);
  const [tipped, setTipped] = useState(false);

  const toggle = (t: string) => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]));

  return (
    <Screen
      background="#fff"
      header={<TopBar leading="close" onBack={() => navigation.navigate("MainTabs")} />}
    >
      <View style={styles.check}><MaterialCommunityIcons name="check" size={64} color={ui.green} /></View>
      <Text style={styles.title}>Visit complete</Text>
      <Text style={styles.sub}>5 h 40 min · AIIMS · with Pooja</Text>

      <Card style={styles.summary}>
        {[
          ["Paid", "₹117"],
          ["Extra time", "None"],
          ["Saved to Vault", "OPD slip, bill, Rx"]
        ].map(([k, v], i) => (
          <View key={k} style={[styles.sRow, i < 2 && styles.sDash]}>
            <Text style={styles.sKey}>{k}</Text>
            <Text style={[styles.sVal, k === "Paid" && { fontWeight: "800" }]}>{v}</Text>
          </View>
        ))}
      </Card>

      <Text style={styles.how}>How was Pooja?</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => setStars(n)} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`}>
            <MaterialCommunityIcons name="star" size={44} color={n <= stars ? "#FFC02E" : "#E3E8F1"} />
          </Pressable>
        ))}
      </View>
      <View style={styles.tags}>
        {tags.map((t) => <Chip key={t} label={t} selected={picked.includes(t)} onPress={() => toggle(t)} />)}
      </View>

      <View style={styles.btns}>
        <OutlineButton title={tipped ? "Tipped ₹30 ✓" : "Tip ₹30"} onPress={() => setTipped(true)} style={{ flex: 1 }} />
        <PrimaryButton
          title="Submit"
          style={{ flex: 1 }}
          onPress={() => Alert.alert("Thank you", "Your feedback was recorded (demo).", [{ text: "OK", onPress: () => navigation.navigate("MainTabs") }])}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  check: { width: 80, height: 80, borderRadius: 40, backgroundColor: "#E3F5EA", alignItems: "center", justifyContent: "center", alignSelf: "center", marginTop: 10 },
  title: { fontSize: 26, fontWeight: "800", color: ui.text, textAlign: "center", marginTop: 18, letterSpacing: -0.4 },
  sub: { fontSize: 14.5, color: ui.muted, textAlign: "center", marginTop: 4 },
  summary: { marginTop: 24, paddingHorizontal: 16, paddingVertical: 4, shadowOpacity: 0 },
  sRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14 },
  sDash: { borderBottomWidth: 1, borderBottomColor: "#E9EDF5", borderStyle: "dashed" },
  sKey: { fontSize: 15.5, color: ui.textSoft },
  sVal: { fontSize: 15.5, color: ui.text, fontWeight: "600" },
  how: { fontSize: 17, fontWeight: "800", color: ui.text, textAlign: "center", marginTop: 28 },
  stars: { flexDirection: "row", justifyContent: "center", gap: 10, marginTop: 14 },
  tags: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 18 },
  btns: { flexDirection: "row", gap: 12, marginTop: 26 }
});
