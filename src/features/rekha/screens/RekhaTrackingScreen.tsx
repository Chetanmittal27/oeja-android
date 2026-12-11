import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { isKnownRoute } from "@/app/navigation/routes";
import { SectionTitle, Pill } from "@/components/kit/Parts";
import { Card, DataState, PageHeader } from "@/components/ui";
import { ActionButton } from "@/features/rekha/components/bookings/ActionButton";
import { whenText } from "@/features/rekha/components/bookings/bookingFormat";
import { MeetingCodeCard } from "@/features/rekha/components/bookings/MeetingCodeCard";
import { RefreshableScreen } from "@/features/rekha/components/bookings/RefreshableScreen";
import { SkeletonList } from "@/features/rekha/components/bookings/Skeleton";
import { WorkerCard } from "@/features/rekha/components/bookings/WorkerCard";
import { EmergencyBar } from "@/features/rekha/components/tracking/EmergencyBar";
import { useNow } from "@/features/rekha/components/tracking/useNow";
import { VisitTimeline } from "@/features/rekha/components/tracking/VisitTimeline";
import { WorkerLocationCard } from "@/features/rekha/components/tracking/WorkerLocationCard";
import { useLiveVisit, useTrackedBookingId } from "@/features/rekha/hooks/rekhaBookingsHooks";
import { categorize, displayStatus, ENDED_VISIT, IN_VISIT } from "@/features/rekha/services/rekhaBookingsService";
import { ui } from "@/theme/ui";

/**
 * Live visit. Everything here is what the backend last reported: visitStatus and timeline steps (with their recorded times)
 * and the worker's last known GPS. Nothing is simulated: no timers advance progress, no route or ETA is drawn.
 * Updates come from controlled polling (see useLiveVisit), not sockets.
 */
export function RekhaTrackingScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const go = (name: string, params?: object) => navigation.navigate(name as never, params as never);
  const paramId: string | undefined = typeof route.params?.bookingId === "string" ? route.params.bookingId : undefined;

  const target = useTrackedBookingId(paramId);
  const { booking: bookingQ, timeline: timelineQ, refreshNow, polling } = useLiveVisit(target.id);
  const now = useNow();
  const b = bookingQ.data;
  const tl = timelineQ.data;
  const category = b ? categorize(b, now) : null;
  const status = b ? displayStatus(b, now) : null;
  const active = category === "active";
  const ended = !!b && ENDED_VISIT.includes(b.visitStatus);
  const showLocation = !!b && b.status === "confirmed" && IN_VISIT.includes(b.visitStatus);

  const footer = !b ? undefined : active ? (
    <EmergencyBar onAlert={isKnownRoute("RekhaEmergency") ? () => go("RekhaEmergency", { bookingId: b.id }) : undefined} />
  ) : ended && b.hasWorker && tl && !tl.rated ? (
    <ActionButton label="Rate this visit" icon="star-outline" onPress={() => go("RekhaRating", { bookingId: b.id })} />
  ) : undefined;

  const loading = target.resolving || (!!target.id && bookingQ.isLoading);

  return (
    <RefreshableScreen onRefresh={() => { void refreshNow(); }} refreshing={bookingQ.isRefetching && !bookingQ.isLoading} footer={footer}>
      <PageHeader title="Live visit" subtitle={b ? [b.hospitalName, whenText(b)].filter(Boolean).join(" · ") : undefined} />
      {loading ? (
        <SkeletonList count={2} />
      ) : (
        <DataState
          error={target.failed || (bookingQ.isError && !b)}
          onRetry={() => { void target.refetch(); void refreshNow(); }}
          empty={!target.id || !b}
          emptyMessage="No Rekha visit to follow right now. When a booking is confirmed, its progress appears here."
        >
          {b && status && (
            <>
              <Card style={styles.statusCard}>
                <View style={styles.statusHead}>
                  <Text style={styles.statusTitle}>Current status</Text>
                  <Pill label={status.label} tone={status.tone} />
                </View>
                <Text style={styles.small}>
                  {b.status !== "confirmed"
                    ? b.status === "pending_payment" ? "This booking is not confirmed yet. It is confirmed once payment is complete." : `This booking is ${status.label.toLowerCase()}.`
                    : ended ? "This visit has ended."
                    : polling ? "This screen checks for updates automatically about every 12 seconds. Pull down to check now." : "Updates are paused while the app is in the background."}
                </Text>
              </Card>

              {b.status === "confirmed" && !b.hasWorker && !ended && (
                <View style={styles.banner}>
                  <MaterialCommunityIcons name="account-search-outline" size={22} color={ui.amber} />
                  <Text style={styles.bannerText}>Oeja is finding a worker for you. Their details appear here as soon as one accepts.</Text>
                </View>
              )}

              {b.hasWorker && b.status === "confirmed" && (
                <>
                  <SectionTitle>Your Rekha worker</SectionTitle>
                  <WorkerCard worker={b.worker}>
                    {isKnownRoute("RekhaChat") && <ActionButton label="Message worker" icon="message-text-outline" tone="outline" onPress={() => go("RekhaChat", { bookingId: b.id })} />}
                  </WorkerCard>
                  <View style={styles.gap} />
                  <MeetingCodeCard bookingId={b.id} status={b.status} visitStatus={b.visitStatus} hasWorker={b.hasWorker} />
                  <ActionButton label="Visit details and support" icon="clipboard-text-outline" tone="outline" onPress={() => go("RekhaVisitActions", { bookingId: b.id })} />
                </>
              )}

              {showLocation && (
                <>
                  <SectionTitle>Worker location</SectionTitle>
                  <WorkerLocationCard gps={b.gps} now={now} checkedAt={bookingQ.dataUpdatedAt} refreshing={bookingQ.isFetching} onRefresh={() => { void refreshNow(); }} />
                </>
              )}

              <SectionTitle>Visit progress</SectionTitle>
              <Card style={styles.timeline}>
                {timelineQ.isLoading ? (
                  <SkeletonList count={1} />
                ) : timelineQ.isError ? (
                  <DataState error onRetry={() => timelineQ.refetch()} />
                ) : (
                  <VisitTimeline steps={tl?.steps ?? []} visitStatus={b.visitStatus} />
                )}
              </Card>

              <View style={styles.links}>
                <ActionButton label="Booking details" icon="text-box-outline" tone="outline" onPress={() => go("RekhaBookingDetails", { bookingId: b.id })} />
              </View>
            </>
          )}
        </DataState>
      )}
    </RefreshableScreen>
  );
}

const styles = StyleSheet.create({
  statusCard: { padding: 16, gap: 8 },
  statusHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  statusTitle: { fontSize: 16, fontWeight: "800", color: ui.text },
  small: { fontSize: 13.5, color: ui.muted, lineHeight: 19 },
  banner: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 16, backgroundColor: ui.amberBg, marginTop: 14 },
  bannerText: { flex: 1, fontSize: 14.5, color: ui.textSoft, lineHeight: 21 },
  gap: { height: 12 },
  timeline: { padding: 16, paddingBottom: 4 },
  links: { marginTop: 16 }
});
