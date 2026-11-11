import React, { useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { IconTile, RoundIconButton } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useNavigation } from "@react-navigation/native";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";

interface Msg { id: number; from: "bot" | "user"; text: string }

const redFlags = ["Breathless", "Chest pain"];
const options = ["Breathless", "Chest pain", "Fever above 101°F", "None"];

export function SymptomsScreen() {
  const navigation = useNavigation<any>();
  const open = useOpenRoute();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollView>(null);
  const [messages, setMessages] = useState<Msg[]>([
    { id: 1, from: "bot", text: "Namaste 🙏 What is bothering Ramesh ji today?" },
    { id: 2, from: "user", text: "Cough and fever" },
    { id: 3, from: "bot", text: "Since when?" },
    { id: 4, from: "user", text: "5 days" },
    { id: 5, from: "bot", text: "Any of these right now? Tap all that apply." }
  ]);
  const [picked, setPicked] = useState<string[]>(["Fever above 101°F"]);
  const [done, setDone] = useState(false);
  const [text, setText] = useState("");

  const toggle = (o: string) => {
    if (done) return;
    setPicked((cur) => {
      if (o === "None") return cur.includes("None") ? [] : ["None"];
      const next = cur.filter((x) => x !== "None");
      return next.includes(o) ? next.filter((x) => x !== o) : [...next, o];
    });
  };

  const send = () => {
    const typed = text.trim();
    if (!typed && picked.length === 0) return;
    const userText = typed || picked.join(", ");
    const urgent = picked.some((p) => redFlags.includes(p));
    const reply = urgent
      ? "That can be serious. Please call 112 or use SOS now. Oeja cannot diagnose."
      : "Thank you. This needs a doctor's opinion. A doctor on OejaCare can talk to you in under 2 minutes. Oeja does not diagnose.";
    setMessages((m) => [
      ...m,
      { id: m.length + 1, from: "user", text: userText },
      { id: m.length + 2, from: "bot", text: reply }
    ]);
    setText("");
    setPicked([]);
    setDone(true);
    setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 50);
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <RoundIconButton icon="chevron-left" onPress={() => navigation.goBack()} label="Go back" />
        <IconTile icon="message-text-outline" bg="#FFF3DA" fg={colors.warning} size={40} radius={13} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>OejaSymp</Text>
          <Text style={styles.sub}>Symptom check · for Ramesh</Text>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={styles.chat} showsVerticalScrollIndicator={false}>
          {messages.map((m) => (
            <View key={m.id} style={[styles.bubble, m.from === "user" ? styles.user : styles.bot]}>
              <Text style={[styles.msg, m.from === "user" && { color: "#fff" }]}>{m.text}</Text>
            </View>
          ))}
          {done ? (
            <View style={styles.ctaRow}>
              <Pressable style={styles.cta} onPress={() => open("Care")}><Text style={styles.ctaText}>Talk to a doctor</Text></Pressable>
              <Pressable style={[styles.cta, styles.ctaRed]} onPress={() => open("SOS")}><Text style={[styles.ctaText, { color: colors.danger }]}>SOS</Text></Pressable>
            </View>
          ) : null}
        </ScrollView>

        <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {!done ? (
            <View style={styles.chips}>
              {options.map((o) => {
                const on = picked.includes(o);
                return (
                  <Pressable key={o} onPress={() => toggle(o)} style={[styles.chip, on && styles.chipOn]} accessibilityRole="button" accessibilityState={{ selected: on }}>
                    <Text style={[styles.chipText, on && { color: "#fff" }]}>{o}</Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
          <View style={styles.inputRow}>
            <View style={styles.inputWrap}>
              <TextInput value={text} onChangeText={setText} placeholder="Type or speak…" placeholderTextColor="#8C98AF" style={styles.input} onSubmitEditing={send} />
              <MaterialCommunityIcons name="microphone-outline" size={22} color={colors.primary} />
            </View>
            <Pressable style={styles.send} onPress={send} accessibilityRole="button" accessibilityLabel="Send">
              <MaterialCommunityIcons name="send-outline" size={22} color="#fff" />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: "#fff", paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  title: { fontSize: 20, fontWeight: "800", color: colors.text },
  sub: { fontSize: 12.5, color: colors.muted, marginTop: 1 },
  chat: { padding: 16, gap: 10 },
  bubble: { maxWidth: "80%", paddingHorizontal: 16, paddingVertical: 12, borderRadius: 18 },
  bot: { alignSelf: "flex-start", backgroundColor: "#fff", borderWidth: 1, borderColor: colors.line, borderTopLeftRadius: 6 },
  user: { alignSelf: "flex-end", backgroundColor: colors.primary, borderTopRightRadius: 6 },
  msg: { fontSize: 15.5, lineHeight: 22, color: colors.text },
  ctaRow: { flexDirection: "row", gap: 10, marginTop: 6 },
  cta: { backgroundColor: "#E7EFFC", borderRadius: 14, paddingHorizontal: 18, paddingVertical: 11 },
  ctaRed: { backgroundColor: colors.dangerLight },
  ctaText: { fontSize: 14.5, fontWeight: "800", color: colors.primary },
  bottom: { backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: colors.line, paddingHorizontal: 16, paddingTop: 14, gap: 12 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 14.5, fontWeight: "600", color: colors.slate },
  inputRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  inputWrap: { flex: 1, height: 46, borderRadius: 23, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 8 },
  input: { flex: 1, fontSize: 15.5, color: colors.text, paddingVertical: 0 },
  send: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }
});
