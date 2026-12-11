import React, { useEffect, useRef } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Card, Pill, SectionTitle, Timeline, type Step } from "@/components/kit/Parts";
import { OutlineButton, Screen, SquareButton, TopBar } from "@/components/kit/ScreenFrame";
import { useForegroundScreen } from "@/services/api/useAccountChanges";
import { useRekhaChat } from "../hooks/rekhaChatHooks";
import { DataState } from "@/components/ui";
import { useRekhaBooking, useRekhaMeetingCode, useRekhaTimeline, useTargetBookingId } from "@/features/rekha/hooks/rekhaHooks";
import { formatClock, formatDate, formatSlot } from "@/features/rekha/services/rekhaService";
import type { RekhaBooking, RekhaTimeline } from "@/features/rekha/types/rekhaTypes";
import { ui } from "@/theme/ui";

const LABELS: Record<string, string> = {
  assigned: "Helper assigned",
  on_the_way: "Helper on the way",
  met_patient: "Met the patient",
  checked_in: "Checked in",
  at_hospital: "At the hospital",
  in_queue: "In the queue",
  in_progress: "Visit in progress",
  test_done: "Tests done",
  leaving: "Leaving the hospital",
  service_ended: "Dropped, service ended",
  completed: "Visit completed",
  closed: "Bill, records and rating"
};
const ORDER = ["assigned", "on_the_way", "met_patient", "at_hospital", "in_queue", "test_done", "leaving", "service_ended", "closed"];
const ENDED = ["service_ended", "completed", "closed"];

/** Recorded steps are done; the next expected one is active; the rest are still to come. Only real events are timed. */
function buildSteps(booking: RekhaBooking, tl: RekhaTimeline | undefined): Step[] {
  const events = (tl?.steps ?? []).filter((e) => LABELS[e.key]);
  const seen = new Set(events.map((e) => e.key));
  const steps: Step[] = events.map((e) => ({ title: LABELS[e.key], sub: [formatClock(e.at), e.note].filter(Boolean).join(" · "), state: "done" }));
  const last = events.length ? Math.max(...events.map((e) => ORDER.indexOf(e.key))) : -1;
  const remaining = ORDER.filter((k, i) => !seen.has(k) && i > last);
  remaining.forEach((k, i) => steps.push({ title: LABELS[k], sub: "", state: i === 0 && booking.status === "confirmed" && !ENDED.includes(booking.visitStatus) ? "active" : "todo" }));
  return steps;
}

export function RekhaTrackingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const target = useTargetBookingId(route.params?.bookingId, (b) => b.status === "confirmed" && b.visitStatus !== "closed");
  const bookingQ = useRekhaBooking(target.id);
  const timelineQ = useRekhaTimeline(target.id);
  const b = bookingQ.data;
  const codeQ = useRekhaMeetingCode(target.id, !!b?.helper && !ENDED.includes(b.visitStatus));
  const tl = timelineQ.data;
  const foreground = useForegroundScreen();
  const chat = useRekhaChat(target.id, foreground && !!b && b.chatMode !== "waiting");
  const previous = useRef<{ id: string; mode: string } | undefined>(undefined);
  const mode = chat.isError ? undefined : chat.data?.mode;
  useEffect(() => {
    if (!foreground || !b || (!mode && b.chatMode !== "waiting")) return;
    const prior = previous.current;
    previous.current = { id: b.id, mode: mode ?? "waiting" };
    if (prior?.id === b.id && prior.mode === "waiting" && mode === "active") {
      navigation.navigate("RekhaChat", { bookingId: b.id });
    }
  }, [b, foreground, mode, navigation]);

  return (
    <Screen
      header={
        <TopBar
          title="Live visit"
          subtitle={b ? `${b.hospitalName || "Rekha visit"} · ${formatDate(b.date)} ${formatSlot(b.slotStart)}` : undefined}
          right={b ? <SquareButton icon="alert-outline" color={ui.red} onPress={() => navigation.navigate("RekhaVisitActions", { bookingId: b.id })} label="Visit emergency and support" /> : undefined}
        />
      }
      footer={b?.helper && ENDED.includes(b.visitStatus) ? <OutlineButton title="Rate this visit" onPress={() => navigation.navigate("RekhaRating", { bookingId: b.id })} /> : undefined}
    >
      <DataState
        loading={target.loading || (!!target.id && bookingQ.isLoading)}
        error={target.error || bookingQ.isError}
        empty={!target.id || !b}
        emptyMessage="No Rekha visits to track. When you book a Rekha, its live progress appears here."
        onRetry={() => { void target.refetch(); void bookingQ.refetch(); void timelineQ.refetch(); }}
      >
        {b && (
          <>
            {b.status !== "confirmed" && (
              <View style={styles.banner}>
                <MaterialCommunityIcons name="information-outline" size={22} color={ui.primary} />
                <Text style={styles.bannerText}>{b.status === "pending_payment" ? "This booking is not confirmed yet. It is confirmed once payment is complete." : `This booking is ${b.status.replace(/_/g, " ")}.`}</Text>
              </View>
            )}

            <Card style={styles.helper}>
              {b.helper ? (
                <>
                  <View style={styles.helperTop}>
                    <View style={styles.av}><Text style={styles.avText}>{b.helper.name.charAt(0).toUpperCase()}</Text></View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.helperName}>{b.helper.name}</Text>
                      <Text style={styles.helperMeta}>
                        {[b.helper.ratingCount > 0 ? `★ ${b.helper.rating}` : "No ratings yet", `${b.helper.trips} visits`, b.helper.languages.join(", ")].filter(Boolean).join(" · ")}
                      </Text>
                      {b.helper.policeVerified && <Pill label="✓ Police verified" tone="green" style={{ marginTop: 6 }} />}
                    </View>
                  </View>
                  {!!codeQ.data && (
                    <View style={styles.code}>
                      <Text style={styles.codeLabel}>Share this code when you meet</Text>
                      <Text style={styles.codeNum} numberOfLines={1}>{codeQ.data.split("").join(" ")}</Text>
                    </View>
                  )}
                </>
              ) : (
                <Text style={styles.helperMeta}>{b.status === "confirmed" ? "A helper has not been assigned yet. You will see their details here once one accepts." : "No helper yet."}</Text>
              )}
            </Card>

            {mode && mode !== "waiting" && (
              <>
                <OutlineButton title={mode === "read_only" ? "View chat history" : `Open chat${chat.data?.unreadCount ? ` · ${chat.data.unreadCount} unread` : ""}`}
                  onPress={() => navigation.navigate("RekhaChat", { bookingId: b.id })} />
                {!!chat.data?.pendingQrCount && <Text style={styles.bannerText}>{chat.data.pendingQrCount} pending payment {chat.data.pendingQrCount === 1 ? "request" : "requests"}</Text>}
              </>
            )}
            <SectionTitle>Visit progress</SectionTitle>
            <DataState loading={timelineQ.isLoading} error={timelineQ.isError} empty={false} onRetry={() => timelineQ.refetch()}>
              <Card style={{ padding: 16, paddingBottom: 4 }}>
                <Timeline steps={buildSteps(b, tl)} />
              </Card>
            </DataState>
            <OutlineButton title="Visit details and support" onPress={() => navigation.navigate("RekhaVisitActions", { bookingId: b.id })} />
          </>
        )}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  helper: { marginTop: 14, padding: 14 },
  helperTop: { flexDirection: "row", gap: 14, alignItems: "center" },
  banner: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14, borderRadius: 16, backgroundColor: ui.primaryTint },
  bannerText: { flex: 1, fontSize: 14, color: ui.textSoft, lineHeight: 20 },
  av: { width: 60, height: 60, borderRadius: 30, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center" },
  avText: { fontSize: 26, fontWeight: "800", color: ui.primary },
  helperName: { fontSize: 20, fontWeight: "800", color: ui.text },
  helperMeta: { fontSize: 13, color: ui.muted, marginTop: 2 },
  code: { marginTop: 12, backgroundColor: ui.amberBg, borderRadius: 14, paddingHorizontal: 16, height: 52, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  codeLabel: { flexShrink: 1, fontSize: 13.5, color: ui.amber },
  codeNum: { fontSize: 24, fontWeight: "800", color: ui.amber, letterSpacing: 2, marginLeft: 8 }
});
