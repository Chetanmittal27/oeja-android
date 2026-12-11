import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Platform, Pressable,
  StyleSheet, Text, TextInput, View, type ViewToken,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";
import { File, Paths } from "expo-file-system";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { BackButton } from "@/components/ui/BackButton";
import { Screen, SquareButton } from "@/components/kit/ScreenFrame";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useForegroundScreen } from "@/services/api/useAccountChanges";
import { getErrorMessage, toApiError } from "@/services/api/apiError";
import { ui } from "@/theme/ui";
import { RekhaChatAttachment, type AttachmentTarget } from "../components/RekhaChatAttachment";
import { isChatAccessError, rekhaChatKey, useRekhaChatHistory } from "../hooks/rekhaChatHooks";
import { useRekhaBooking, useRekhaTimeline } from "../hooks/rekhaHooks";
import { rekhaChatService } from "../services/rekhaChatService";
import { formatClock, rupees } from "../services/rekhaService";
import type { RekhaChatFile, RekhaChatMessage, RekhaOutgoingMessage, RekhaQrAction } from "../types/rekhaChatTypes";

const QUICK_REPLIES = ["Please proceed.", "Please share the receipt.", "Please collect the reports.", "Please wait for confirmation.", "Keep me updated."];
const QR_STATUS = { pending_approval: "Awaiting approval", approved_paid: "Approved", rejected: "Rejected", flagged_fake_qr: "Reported as suspicious" };
const MILESTONES: Record<string, string> = {
  assigned: "Service person assigned", checked_in: "Meeting code verified",
  met_patient: "Service started", in_progress: "Visit started", at_hospital: "Reached the hospital",
  in_queue: "Waiting in the queue", test_done: "Tests or consultation completed",
  leaving: "Leaving the hospital", service_ended: "Service ended", completed: "Visit completed",
  closed: "Visit closed", shift_handed_over: "Service person handover completed",
};
type Row = { key: string; at: number; message?: RekhaChatMessage; label?: string };
const day = (time: number) => new Date(time).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
const ID = () => globalThis.crypto?.randomUUID?.() ?? `rekha-${Date.now()}-${Math.random().toString(36).slice(2)}`;
const cleanup = (attachment?: RekhaChatFile) => {
  if (Platform.OS !== "web" && attachment?.uri.startsWith(Paths.cache.uri.replace(/\/$/, "") + "/")) {
    try { new File(attachment.uri).delete(); } catch { /* picker files can be evicted by the OS */ }
  }
};

export function RekhaChatScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaChat">>();
  const { uid } = usePatientScope();
  return <Conversation key={`${uid}:${params.bookingId}`} bookingId={params.bookingId} uid={uid} />;
}

function Conversation({ bookingId, uid }: { bookingId: string; uid: string }) {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const foreground = useForegroundScreen();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const chat = useRekhaChatHistory(bookingId, foreground);
  const latest = chat.data?.pages[0];
  const booking = useRekhaBooking(bookingId);
  const timeline = useRekhaTimeline(bookingId);
  const [draft, setDraft] = useState("");
  const [file, setFile] = useState<RekhaChatFile>();
  const [choices, setChoices] = useState(false);
  const [preview, setPreview] = useState<AttachmentTarget>();
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState<RekhaOutgoingMessage>();
  const [progress, setProgress] = useState<number>();
  const [confirmation, setConfirmation] = useState<{ id: string; action: RekhaQrAction }>();
  const pickerFile = useRef<RekhaChatFile | undefined>(undefined);
  const busy = useRef(false);
  const alive = useRef(true);
  const list = useRef<FlatList<Row>>(null);
  const readInFlight = useRef(new Set<string>());
  const [visibleIds, setVisibleIds] = useState<string[]>([]);
  const denied = isChatAccessError(chat.error);
  const connectionError = chat.isError && !chat.isFetchNextPageError;
  const active = foreground && !denied && latest?.mode === "active" && !connectionError;
  const refresh = () => qc.invalidateQueries({ queryKey: rekhaChatKey(uid, bookingId) });

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; cleanup(pickerFile.current); };
  }, []);

  useEffect(() => {
    if (!denied) return;
    setPreview(undefined);
    setDraft("");
    setFailed(undefined);
    cleanup(pickerFile.current);
    pickerFile.current = undefined;
    setFile(undefined);
  }, [denied]);

  const send = useMutation({
    mutationFn: (message: RekhaOutgoingMessage) => rekhaChatService.send(bookingId, message, setProgress),
    onSuccess: (_, message) => {
      cleanup(message.attachment);
      pickerFile.current = undefined;
      setFile(undefined);
      setDraft("");
      setFailed(undefined);
      setFeedback("Sent");
      void refresh();
      list.current?.scrollToOffset({ offset: 0, animated: true });
    },
    onError: (error, message) => {
      setFailed(message);
      setFeedback(getErrorMessage(error));
      if (isChatAccessError(error) || toApiError(error).kind === "conflict") void refresh();
    },
    onSettled: () => { busy.current = false; setProgress(undefined); },
  });
  const qr = useMutation({
    mutationFn: ({ id, action }: { id: string; action: RekhaQrAction }) => rekhaChatService.decide(bookingId, id, action),
    onSuccess: () => { setConfirmation(undefined); setFeedback("Payment request updated."); },
    onError: (error) => { setConfirmation(undefined); setFeedback(getErrorMessage(error)); },
    onSettled: () => { busy.current = false; void refresh(); },
  });

  const unreadIds = useMemo(() => new Set(chat.data?.pages.flatMap((page) => page.unreadMessageIds)), [chat.data]);
  const readVisible = useRef<(ids: string[]) => void>(() => {});
  readVisible.current = (ids) => setVisibleIds(ids);
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken<Row>[] }) => {
    readVisible.current(viewableItems.flatMap(({ item }) => item.message ? [item.message._id] : []));
  });
  useEffect(() => {
    if (!foreground || denied || !chat.data || chat.isError) return;
    const ids = visibleIds.filter((id) => unreadIds.has(id) && !readInFlight.current.has(id)).slice(0, 50);
    if (!ids.length) return;
    ids.forEach((id) => readInFlight.current.add(id));
    void rekhaChatService.read(bookingId, ids).then(() => {
      void qc.invalidateQueries({ queryKey: rekhaChatKey(uid, bookingId) });
      void qc.invalidateQueries({ queryKey: ["patient", uid, "notifications"] });
      void qc.invalidateQueries({ queryKey: ["rekha", uid, "bookings"] });
    }).catch(() => { ids.forEach((id) => readInFlight.current.delete(id)); });
  }, [bookingId, chat.data, chat.isError, denied, foreground, qc, uid, unreadIds, visibleIds]);

  const rows = useMemo(() => {
    if (denied || !latest || latest.mode === "waiting") return [];
    const pages = chat.data?.pages ?? [];
    const messages = new Map([...pages].reverse().flatMap((page) => page.messages.map((item) => [item._id, item] as const)));
    const earliest = Math.min(...Array.from(messages.values(), (item) => Date.parse(item.createdAt)));
    const more = pages.at(-1)?.nextCursor;
    const steps = (timeline.data?.steps ?? []).flatMap((step, index) =>
      step.at && MILESTONES[step.key] && (!more || step.at >= earliest)
        ? [{ at: step.at, key: `step-${index}-${step.at}`, label: MILESTONES[step.key] }] : []);
    return [...steps, ...Array.from(messages.values(), (message) => ({ at: Date.parse(message.createdAt), key: message._id, message }))]
      .sort((a, b) => b.at - a.at || b.key.localeCompare(a.key)) as Row[];
  }, [chat.data, denied, latest, timeline.data]);

  async function pick(kind: "document" | "gallery" | "camera") {
    if (!active || busy.current) return;
    setChoices(false);
    try {
      let next: RekhaChatFile | undefined;
      if (kind === "document") {
        const result = await DocumentPicker.getDocumentAsync({ type: ["application/pdf", "image/jpeg", "image/png"], copyToCacheDirectory: true });
        next = result.assets?.[0];
      } else {
        if (kind === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
          setFeedback("Allow camera access to take a photo.");
          return;
        }
        const result = await (kind === "camera" ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ["images"], quality: 0.85 });
        const asset = result.assets?.[0];
        if (asset) next = { uri: asset.uri, name: asset.fileName || (asset.mimeType === "image/png" ? "Photo.png" : "Photo.jpg"), mimeType: asset.mimeType, size: asset.fileSize };
      }
      if (!next) return;
      if (!alive.current) { cleanup(next); return; }
      if ((next.size ?? 0) > 10 * 1024 * 1024
          || (next.mimeType && !["image/jpeg", "image/png", "application/pdf"].includes(next.mimeType))
          || (!next.mimeType && !/\.(jpe?g|png|pdf)$/i.test(next.name))) {
        cleanup(next);
        setFeedback("Choose a JPEG, PNG or PDF file up to 10 MB.");
        return;
      }
      cleanup(pickerFile.current);
      pickerFile.current = next;
      setFile(next);
      setFailed(undefined);
      setFeedback("");
    } catch (error) { setFeedback(getErrorMessage(error)); }
  }

  function submit(message?: RekhaOutgoingMessage) {
    if (!active || busy.current || (!message && !draft.trim() && !file)) return;
    busy.current = true;
    setChoices(false);
    setFeedback("");
    send.mutate(message ?? { key: ID(), text: draft.trim(), attachment: file });
  }

  const helper = booking.data?.helper;
  const reference = `Booking #${bookingId.slice(-8).toUpperCase()}`;
  const status = (latest?.visitStatus ?? booking.data?.visitStatus ?? "").replace(/_/g, " ");
  const header = (
    <View style={styles.header}>
      <BackButton onPress={() => navigation.canGoBack() ? navigation.goBack() : navigation.navigate("RekhaTracking", { bookingId })} />
      {!denied && helper && (helper.photoUrl ? (
        <Image source={{ uri: helper.photoUrl }} style={styles.avatar} accessibilityLabel={helper.name} />
      ) : (
        <View style={styles.avatar}><Text style={styles.initial}>{helper.name.slice(0, 1).toUpperCase()}</Text></View>
      ))}
      <View style={styles.headerText}>
        <Text style={styles.title} numberOfLines={1}>{!denied && helper ? helper.name : "Rekha chat"}</Text>
        <Text style={styles.meta} numberOfLines={1}>{reference}{status && !denied ? ` · ${status}` : ""}</Text>
      </View>
      {!denied && <SquareButton icon="clipboard-text-outline" label="Booking details" onPress={() => navigation.navigate("RekhaVisitActions", { bookingId })} />}
    </View>
  );

  return (
    <Screen header={header} scroll={false} contentStyle={styles.frame}>
      <KeyboardAvoidingView style={styles.body} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {denied ? <Text style={styles.state}>You do not have access to this conversation.</Text> :
          !latest ? (
            chat.isError ? <Action label="Could not load chat. Retry" onPress={() => void chat.refetch()} /> :
              <ActivityIndicator style={styles.state} color={ui.primary} accessibilityLabel="Loading conversation" />
          ) : latest.mode === "waiting" ? (
            <Text style={styles.state}>Chat opens after the service person verifies the meeting code and starts the visit.</Text>
          ) : (
            <>
              {connectionError && <Action label="Connection unavailable. Retry" onPress={() => void chat.refetch()} />}
              {latest.pendingQrCount > 0 && <Text style={styles.banner}>{latest.pendingQrCount} payment {latest.pendingQrCount === 1 ? "request awaits" : "requests await"} approval</Text>}
              <FlatList
                ref={list}
                inverted
                data={rows}
                keyExtractor={(row) => row.key}
                keyboardShouldPersistTaps="handled"
                maintainVisibleContentPosition={{ minIndexForVisible: 0, autoscrollToTopThreshold: 80 }}
                contentContainerStyle={styles.thread}
                onViewableItemsChanged={onViewableItemsChanged.current}
                viewabilityConfig={viewability}
                ListEmptyComponent={<Text style={[styles.state, styles.invertedEmpty]}>No messages yet.</Text>}
                ListFooterComponent={chat.hasNextPage ?
                  <Action label={chat.isFetchingNextPage ? "Loading…" : chat.isFetchNextPageError ? "Retry earlier messages" : "Load earlier messages"}
                    onPress={chat.isFetching ? undefined : () => void chat.fetchNextPage({ cancelRefetch: false })} /> : null}
                renderItem={({ item, index }) => {
                  const previous = rows[index + 1];
                  const message = item.message;
                  const payment = message?.qrPayment;
                  return (
                    <View style={styles.row}>
                      {(!previous || day(previous.at) !== day(item.at)) && <Text style={styles.date}>{day(item.at)}</Text>}
                      {!message || message.senderRole === "System" ? (
                        <Text style={styles.system}>{item.label ?? message?.text} · {formatClock(item.at)}</Text>
                      ) : (
                        <View style={[styles.bubble, message.senderUser === uid ? styles.outgoing : styles.incoming]}>
                          {message.senderUser !== uid && <Text style={styles.sender}>{message.senderName || message.senderRole}</Text>}
                          {!!message.text && <Text selectable style={styles.message}>{message.text}</Text>}
                          {message.hasAttachment && <Action label={message.attachmentName || "View attachment"} onPress={() => setPreview({ messageId: message._id, part: "attachment" })} />}
                          {payment && (
                            <View style={styles.payment}>
                              <Text style={styles.sender}>Hospital payment request</Text>
                              <Text style={styles.title}>{rupees(payment.amountPaise)}</Text>
                              <Text style={styles.message}>{payment.payeeName}</Text>
                              {!!payment.payeeVpa && <Text selectable style={styles.meta}>{payment.payeeVpa}</Text>}
                              <Text style={styles.meta}>{payment.purpose} · {reference}</Text>
                              <Text style={styles.sender}>{QR_STATUS[payment.status] ?? payment.status}</Text>
                              <Text style={styles.meta}>Approval records your decision. Settlement is unverified.</Text>
                              {payment.hasImage && <Action label="View QR" onPress={() => setPreview({ messageId: message._id, part: "qr" })} />}
                              {payment.hasReceipt && <Action label="View receipt" onPress={() => setPreview({ messageId: message._id, part: "receipt" })} />}
                              {payment.status === "pending_approval" && active && <View style={styles.actions}>
                                {payment.canApprove && <Action label="Approve" onPress={() => setConfirmation({ id: message._id, action: "approve" })} />}
                                <Action label="Reject" onPress={() => setConfirmation({ id: message._id, action: "reject" })} />
                                <Action label="Flag suspicious" onPress={() => setConfirmation({ id: message._id, action: "flag_fake_qr" })} />
                              </View>}
                            </View>
                          )}
                          <Text style={styles.time}>{unreadIds.has(message._id) && !readInFlight.current.has(message._id) ? "New · " : ""}{formatClock(item.at)}{message.senderUser === uid ? " · Sent" : ""}</Text>
                        </View>
                      )}
                    </View>
                  );
                }}
              />
              <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, 8) }]}>
                {!!feedback && <Text style={styles.meta} accessibilityLiveRegion="polite">{feedback}</Text>}
                {confirmation && active && <View style={styles.payment}>
                  <Text style={styles.message}>Confirm {confirmation.action === "flag_fake_qr" ? "reporting this request as suspicious" : `${confirmation.action === "approve" ? "approval" : "rejection"} of this request`}?</Text>
                  <View style={styles.actions}>
                    <Action label="Back" onPress={() => setConfirmation(undefined)} />
                    <Action label={qr.isPending ? "Updating…" : "Confirm"} onPress={() => {
                      if (!busy.current) { busy.current = true; qr.mutate(confirmation); }
                    }} />
                  </View>
                </View>}
                {latest.mode === "read_only" && <Text style={styles.meta}>This conversation is read-only.</Text>}
                {active && (
                  <>
                    {choices && <View style={styles.actions}>
                      {Platform.OS !== "web" && <Action label="Camera" onPress={() => void pick("camera")} />}
                      <Action label="Gallery" onPress={() => void pick("gallery")} />
                      <Action label="Document" onPress={() => void pick("document")} />
                    </View>}
                    <FlatList horizontal data={QUICK_REPLIES} keyExtractor={(reply) => reply} keyboardShouldPersistTaps="handled"
                      renderItem={({ item }) => <Action label={item} onPress={() => { if (!send.isPending) { setDraft(item); setFailed(undefined); } }} />}
                      showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quick} />
                    {file && <View style={styles.actions}>
                      <Text style={styles.meta}>{file.name}</Text>
                      <Action label="Remove file" onPress={send.isPending ? undefined : () => { cleanup(file); pickerFile.current = undefined; setFile(undefined); setFailed(undefined); }} />
                    </View>}
                    {failed && <Action label="Retry message" onPress={() => submit(failed)} />}
                    {send.isPending && <Text accessibilityLiveRegion="polite" style={styles.meta}>{progress === undefined ? "Sending…" : `Uploading ${progress}%`}</Text>}
                    <View style={styles.composer}>
                      <SquareButton icon="paperclip" label="Attach a file" onPress={() => { if (!send.isPending) setChoices(!choices); }} />
                      <TextInput value={draft} onChangeText={(value) => { setDraft(value); setFailed(undefined); }} editable={!send.isPending}
                        multiline maxLength={2000} accessibilityLabel="Message" placeholder="Message" placeholderTextColor={ui.muted} style={styles.input} />
                      <Pressable accessibilityRole="button" accessibilityLabel="Send message" onPress={() => submit(failed)}
                        disabled={send.isPending || (!draft.trim() && !file)} style={({ pressed }) => [styles.send, (pressed || send.isPending || (!draft.trim() && !file)) && styles.dim]}>
                        <MaterialCommunityIcons name="send" size={21} color={ui.card} />
                      </Pressable>
                    </View>
                  </>
                )}
              </View>
            </>
          )}
        {preview && foreground && !denied && <RekhaChatAttachment key={`${preview.messageId}:${preview.part}`} bookingId={bookingId} target={preview} close={() => setPreview(undefined)} />}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const viewability = { itemVisiblePercentThreshold: 55 };
function Action({ label, onPress }: { label: string; onPress?: () => void }) {
  return <Pressable disabled={!onPress} accessibilityRole="button" onPress={onPress} style={styles.action}>
    <Text style={styles.actionText}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  frame: { paddingHorizontal: 0, paddingBottom: 0 },
  body: { flex: 1, minHeight: 0 },
  header: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, backgroundColor: ui.card, borderBottomWidth: 1, borderColor: ui.border },
  headerText: { flex: 1, minWidth: 0 },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center" },
  initial: { color: ui.primary, fontWeight: "800", fontSize: 18 },
  title: { color: ui.text, fontSize: 17, fontWeight: "800" },
  meta: { color: ui.textSoft, fontSize: 12 },
  state: { textAlign: "center", margin: 24, color: ui.textSoft, lineHeight: 21 },
  invertedEmpty: { transform: [{ scaleY: -1 }] },
  banner: { textAlign: "center", padding: 8, color: ui.text, backgroundColor: ui.amberBg, fontSize: 12 },
  thread: { paddingHorizontal: 12, paddingVertical: 10 },
  row: { gap: 8, marginBottom: 8 },
  date: { alignSelf: "center", backgroundColor: ui.grey, borderRadius: 14, paddingHorizontal: 10, paddingVertical: 5, color: ui.textSoft, fontSize: 12 },
  system: { color: ui.textSoft, textAlign: "center", fontSize: 12, paddingHorizontal: 18, paddingVertical: 5 },
  bubble: { maxWidth: "88%", minWidth: 82, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 9, gap: 4 },
  outgoing: { alignSelf: "flex-end", backgroundColor: ui.primaryTint, borderBottomRightRadius: 4 },
  incoming: { alignSelf: "flex-start", backgroundColor: ui.card, borderBottomLeftRadius: 4 },
  sender: { color: ui.primary, fontSize: 12, fontWeight: "800" },
  message: { color: ui.text, fontSize: 15, lineHeight: 21 },
  time: { color: ui.textSoft, fontSize: 11, alignSelf: "flex-end" },
  payment: { padding: 10, gap: 6, borderWidth: 1, borderColor: ui.border, borderRadius: 12, backgroundColor: ui.card },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 5 },
  bottom: { backgroundColor: ui.card, borderTopWidth: 1, borderColor: ui.border, padding: 8, gap: 4 },
  quick: { gap: 5 },
  action: { minHeight: 44, justifyContent: "center", borderRadius: 12, paddingHorizontal: 10 },
  actionText: { color: ui.primary, fontSize: 13, fontWeight: "700" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1, minHeight: 42, maxHeight: 108, paddingHorizontal: 12, paddingVertical: 9, color: ui.text, backgroundColor: ui.bg, borderRadius: 14 },
  send: { borderRadius: 14, backgroundColor: ui.primary, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  dim: { opacity: 0.5 },
});
