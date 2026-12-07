import React, { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { BackButton, IconTile } from "@/components/ui";
import { colors } from "@/theme/colors";
import { useNavigation } from "@react-navigation/native";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { careService, type ChatMsg } from "@/features/care/services/careService";
import { DataState } from "@/components/ui";
import { toApiError } from "@/services/api/apiError";

export function SymptomsScreen() {
  const navigation = useNavigation<any>();
  const open = useOpenRoute();
  const insets = useSafeAreaInsets();
  const scroller = useRef<ScrollView>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error" | "unavailable" | "closed">("loading");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState(false);
  const [text, setText] = useState("");
  const { enabled } = usePatientScope();

  const start = useCallback(() => {
    setState("loading");
    careService.startChat().then(
      (r) => { setSessionId(r.sessionId); setMessages(r.messages); setState("ready"); },
      (error) => setState(toApiError(error).code === "LEGACY_AI_DISABLED" ? "unavailable" : "error")
    );
  }, []);

  useEffect(() => {
    if (enabled) start();
    else setState("error");
  }, [enabled, start]);

  const scrollEnd = () => setTimeout(() => scroller.current?.scrollToEnd({ animated: true }), 50);

  const send = async () => {
    const typed = text.trim();
    if (!typed || !sessionId || sending) return;
    setSending(true);
    setSendError(false);
    try {
      const r = await careService.sendChat(sessionId, typed);
      setMessages((m) => [...m, r.user, r.bot]);
      setText("");
      scrollEnd();
    } catch {
      setSendError(true);
    } finally {
      setSending(false);
    }
  };

  const close = async () => {
    if (!sessionId || sending) return;
    setSending(true);
    setSendError(false);
    try {
      await careService.closeChat(sessionId);
      setSessionId(null);
      setState("closed");
    } catch {
      setSendError(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <BackButton onPress={() => navigation.goBack()} />
        <IconTile icon="message-text-outline" bg="#FFF3DA" fg={colors.warning} size={40} radius={13} />
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Health Chat</Text>
        </View>
        {state === "ready" && <Pressable onPress={close} disabled={sending} accessibilityRole="button"><Text style={styles.ctaText}>Close session</Text></Pressable>}
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView ref={scroller} style={{ flex: 1 }} contentContainerStyle={styles.chat} showsVerticalScrollIndicator={false}>
          <DataState loading={state === "loading"} error={state === "error"} empty={state === "ready" && messages.length === 0} emptyMessage="No messages yet. Describe how you feel to begin." onRetry={start}>
            {messages.map((m) => (
              <View key={m.id} style={[styles.bubble, m.from === "user" ? styles.user : styles.bot]}>
                <Text style={[styles.msg, m.from === "user" && { color: "#fff" }]}>{m.text}</Text>
              </View>
            ))}
          </DataState>
          {sendError ? <Text style={styles.err}>Could not complete the chat action. Please try again.</Text> : null}
          {state === "unavailable" && <Text style={styles.sub}>Health Chat is unavailable on this service.</Text>}
          {state === "closed" && <Pressable onPress={start} accessibilityRole="button"><Text style={styles.ctaText}>Start a new session</Text></Pressable>}
          <View style={styles.ctaRow}>
            <Pressable style={styles.cta} onPress={() => open("BookAppointment")}><Text style={styles.ctaText}>Book appointment</Text></Pressable>
            <Pressable style={[styles.cta, styles.ctaRed]} onPress={() => open("SOS")}><Text style={[styles.ctaText, { color: colors.danger }]}>SOS</Text></Pressable>
          </View>
        </ScrollView>

        {state === "ready" && <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Text style={styles.disclaimer}>General guidance only, not a diagnosis. In an emergency call 112.</Text>
          <View style={styles.inputRow}>
            <View style={styles.inputWrap}>
              <TextInput value={text} onChangeText={setText} placeholder="Describe how you feel…" placeholderTextColor="#8C98AF" maxLength={500} style={styles.input} onSubmitEditing={send} editable={state === "ready"} />
            </View>
            <Pressable style={styles.send} onPress={send} accessibilityRole="button" accessibilityLabel="Send">
              <MaterialCommunityIcons name="send-outline" size={22} color="#fff" />
            </Pressable>
          </View>
        </View>}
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
  err: { fontSize: 13, color: colors.danger },
  disclaimer: { fontSize: 12, color: colors.muted },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, alignItems: "center", justifyContent: "center" },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 14.5, fontWeight: "600", color: colors.slate },
  inputRow: { flexDirection: "row", gap: 10, alignItems: "center" },
  inputWrap: { flex: 1, height: 46, borderRadius: 23, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.background, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 8 },
  input: { flex: 1, fontSize: 15.5, color: colors.text, paddingVertical: 0 },
  send: { width: 46, height: 46, borderRadius: 15, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }
});
