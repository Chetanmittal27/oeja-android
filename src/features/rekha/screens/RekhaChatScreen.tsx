import React, { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState } from "@/components/ui";
import { ChatAttachment } from "@/features/rekha/components/visit/ChatAttachment";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { ActionButton, KeyValue, Notice } from "@/features/rekha/components/visit/VisitParts";
import { formatDateTime, label, rupees, visitError } from "@/features/rekha/components/visit/visitFormat";
import { useMaskedCall, useSendChatText, useVisitChat } from "@/features/rekha/hooks/rekhaVisitHooks";
import type { ChatMessage } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";

interface OutboxItem { key: string; text: string; state: "sending" | "failed"; error?: string }

const roleLabel = (role: string) => (role === "Helper" ? "Worker" : role === "Patient" ? "Family" : role === "Admin" ? "Oeja support" : role === "System" ? "Oeja" : role);

export function RekhaChatScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaChat">>();
  const bookingId = params?.bookingId;
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const chat = useVisitChat(bookingId);
  const send = useSendChatText(bookingId);
  const call = useMaskedCall(bookingId);
  const [draft, setDraft] = useState("");
  const [outbox, setOutbox] = useState<OutboxItem[]>([]);
  const listRef = useRef<ScrollView>(null);

  const patch = (key: string, change: Partial<OutboxItem> | null) =>
    setOutbox((all) => (change ? all.map((o) => (o.key === key ? { ...o, ...change } : o)) : all.filter((o) => o.key !== key)));

  async function deliver(key: string, text: string) {
    patch(key, { state: "sending", error: undefined });
    try {
      await send.mutateAsync(text);
      patch(key, null);
    } catch (e) {
      patch(key, { state: "failed", error: visitError(e, "The message was not sent. Keep it under 2000 characters and try again.") });
    }
  }

  function submit() {
    const text = draft.trim();
    if (!text) return;
    const key = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setOutbox((all) => [...all, { key, text, state: "sending" }]);
    setDraft("");
    void deliver(key, text);
  }

  const messages = chat.data ?? [];

  return (
    <VisitFrame
      title="Messages"
      bookingId={bookingId}
      scroll={false}
      footer={() => (
        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="Message to the worker"
            placeholder="Write a message"
            placeholderTextColor={colors.placeholder}
            value={draft}
            onChangeText={setDraft}
            maxLength={2000}
            multiline
            style={styles.input}
          />
          <Pressable accessibilityRole="button" accessibilityLabel="Send message" disabled={!draft.trim()} onPress={submit} style={[styles.send, !draft.trim() && { opacity: 0.45 }]}>
            <MaterialCommunityIcons name="send" size={24} color={colors.white} />
          </Pressable>
        </View>
      )}
    >
      {(booking) => (
        <ScrollView
          ref={listRef}
          style={styles.flex}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        >
          <Notice title="Private chat">
            Messages stay inside Oeja and are visible to your family, the assigned worker and Oeja support. Never share OTPs, card details or phone numbers. Oeja never asks you to pay a worker directly.
          </Notice>
          <Text style={styles.poll}>No live connection is available yet, so new messages appear within about 15 seconds while this screen is open.</Text>

          <Card style={styles.callCard}>
            <ActionButton
              label="Call worker privately"
              icon="phone-outline"
              tone="outline"
              busy={call.isPending}
              disabled={!booking.hasHelper}
              onPress={() => call.mutate()}
            />
            {!booking.hasHelper ? <Text style={styles.hint}>A worker is not assigned yet, so there is nobody to call.</Text> : null}
            {call.isError ? <Notice tone="danger">{visitError(call.error, "The private call could not be set up. Please try again.")}</Notice> : null}
            {call.data ? (
              <View>
                <Notice tone="warn" title="Test bridge (sandbox)">
                  This is a sandbox call bridge. Oeja has issued the details below but does not place or connect a call, and the PIN is not tied to either person.
                </Notice>
                {call.data.bridgeNumber ? <KeyValue k="Bridge number" v={call.data.bridgeNumber} /> : null}
                {call.data.pin ? <KeyValue k="Session PIN" v={call.data.pin} /> : null}
                {call.data.expiresAt ? <KeyValue k="Valid until" v={formatDateTime(call.data.expiresAt)} last /> : null}
                <Text style={styles.hint}>{call.data.notice || "Your personal phone number stays hidden."}</Text>
              </View>
            ) : null}
          </Card>

          <DataState loading={chat.isLoading} error={chat.isError && !chat.data} onRetry={() => void chat.refetch()}>
            {messages.length === 0 && outbox.length === 0 ? (
              <View style={styles.empty}>
                <MaterialCommunityIcons name="message-text-outline" size={44} color={colors.muted} />
                <Text style={styles.emptyText}>No messages yet. Write to your worker here during the visit.</Text>
              </View>
            ) : null}
            {chat.isError && chat.data ? <Notice tone="warn">Could not refresh messages. Showing the last ones we received.</Notice> : null}
            {messages.map((m) => (
              <Bubble key={m.id} m={m} onReview={() => navigation.navigate("RekhaQr", { bookingId: booking.id })} />
            ))}
            {outbox.map((o) => (
              <View key={o.key} style={[styles.row, styles.mine]}>
                <View style={[styles.bubble, styles.bubbleMine, o.state === "failed" && styles.bubbleFailed]}>
                  <Text style={[styles.text, styles.textMine]}>{o.text}</Text>
                  {o.state === "sending" ? <Text style={styles.metaMine}>Sending…</Text> : null}
                </View>
                {o.state === "failed" ? (
                  <View style={styles.failed} accessibilityRole="alert">
                    <Text style={styles.failedText}>{o.error}</Text>
                    <View style={styles.failedActions}>
                      <Pressable accessibilityRole="button" onPress={() => void deliver(o.key, o.text)} style={styles.small}><Text style={styles.smallText}>Retry</Text></Pressable>
                      <Pressable accessibilityRole="button" onPress={() => { setDraft((d) => d || o.text); patch(o.key, null); }} style={styles.small}><Text style={styles.smallText}>Edit</Text></Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            ))}
          </DataState>
        </ScrollView>
      )}
    </VisitFrame>
  );
}

function Bubble({ m, onReview }: { m: ChatMessage; onReview: () => void }) {
  if (m.senderRole === "System") {
    return <Text style={styles.system}>{m.text || label(m.messageType)}</Text>;
  }
  const mine = m.senderRole === "Patient";
  return (
    <View style={[styles.row, mine ? styles.mine : styles.theirs]}>
      <Text style={styles.who}>{[m.senderName, roleLabel(m.senderRole)].filter((x, i, a) => x && a.indexOf(x) === i).join(" · ")}</Text>
      <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
        {m.text ? <Text style={[styles.text, mine && styles.textMine]}>{m.text}</Text> : null}
        {m.messageType !== "text" && m.messageType !== "qr_payment_request" ? <Text style={[styles.kind, mine && styles.textMine]}>{label(m.messageType)}</Text> : null}
        <ChatAttachment url={m.attachmentUrl} name={m.attachmentName} mime={m.attachmentMimeType} />
        {m.qr ? (
          <View style={styles.qr}>
            <Text style={styles.qrTitle}>Payment request</Text>
            <Text style={styles.text}>{m.qr.payeeName || "Unnamed payee"} · {rupees(m.qr.amountPaise)}</Text>
            <Text style={styles.kind}>{label(m.qr.status)}</Text>
            <ActionButton label="Review request" tone="outline" onPress={onReview} />
          </View>
        ) : null}
      </View>
      {m.createdAt ? <Text style={styles.meta}>{formatDateTime(m.createdAt)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  poll: { fontSize: 12.5, color: colors.muted, marginTop: 8, lineHeight: 18 },
  callCard: { padding: 14, marginTop: 12, gap: 8 },
  hint: { fontSize: 13.5, color: colors.textMuted, lineHeight: 20 },
  empty: { alignItems: "center", gap: 10, paddingVertical: 40 },
  emptyText: { fontSize: 15, color: colors.textMuted, textAlign: "center", lineHeight: 22, maxWidth: 280 },
  row: { marginTop: 14, maxWidth: "88%" },
  mine: { alignSelf: "flex-end", alignItems: "flex-end" },
  theirs: { alignSelf: "flex-start", alignItems: "flex-start" },
  who: { fontSize: 12.5, fontWeight: "700", color: colors.slate, marginBottom: 3 },
  bubble: { borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleMine: { backgroundColor: colors.primary },
  bubbleTheirs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  bubbleFailed: { backgroundColor: colors.danger },
  text: { fontSize: 16, lineHeight: 23, color: colors.text },
  textMine: { color: colors.white },
  kind: { fontSize: 13, fontWeight: "700", color: colors.slate, marginTop: 4 },
  meta: { fontSize: 11.5, color: colors.muted, marginTop: 3 },
  metaMine: { fontSize: 12, color: colors.white, opacity: 0.85, marginTop: 3 },
  system: { alignSelf: "center", fontSize: 13, color: colors.muted, marginTop: 14, textAlign: "center" },
  qr: { marginTop: 8, gap: 4, minWidth: 220 },
  qrTitle: { fontSize: 14, fontWeight: "800", color: colors.text },
  failed: { marginTop: 4, alignItems: "flex-end", gap: 6 },
  failedText: { fontSize: 13.5, color: colors.dangerDark, textAlign: "right", lineHeight: 19 },
  failedActions: { flexDirection: "row", gap: 8 },
  small: { minHeight: 44, minWidth: 72, paddingHorizontal: 16, borderRadius: 12, borderWidth: 1.5, borderColor: colors.danger, alignItems: "center", justifyContent: "center" },
  smallText: { color: colors.danger, fontSize: 15, fontWeight: "800" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 10, width: "100%", maxWidth: 560, alignSelf: "center" },
  input: { flex: 1, minHeight: 52, maxHeight: 130, backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.text },
  send: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }
});
