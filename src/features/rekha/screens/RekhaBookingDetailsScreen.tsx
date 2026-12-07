import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { isKnownRoute } from "@/app/navigation/routes";
import { Card as KitCard, Chevron, ListRow, Pill, SectionTitle } from "@/components/kit/Parts";
import { Card, DataState, PageHeader, Sheet } from "@/components/ui";
import { ActionButton } from "@/features/rekha/components/bookings/ActionButton";
import { serviceName, whenText } from "@/features/rekha/components/bookings/bookingFormat";
import { InfoRow } from "@/features/rekha/components/bookings/InfoRow";
import { MeetingCodeCard } from "@/features/rekha/components/bookings/MeetingCodeCard";
import { RefreshableScreen } from "@/features/rekha/components/bookings/RefreshableScreen";
import { SkeletonList } from "@/features/rekha/components/bookings/Skeleton";
import { WorkerCard } from "@/features/rekha/components/bookings/WorkerCard";
import { EmergencyBar } from "@/features/rekha/components/tracking/EmergencyBar";
import { useBookingDetail, useBookingTimeline, useCancelBooking, usePatientNames, usePaymentStatus } from "@/features/rekha/hooks/rekhaBookingsHooks";
import { cancelEligibility, categorize, displayStatus, ENDED_VISIT, paymentStateLabel, type RkBooking } from "@/features/rekha/services/rekhaBookingsService";
import { formatClock, rupees } from "@/features/rekha/services/rekhaService";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { ui, type TileTone } from "@/theme/ui";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;
interface ActionRow { route: string; icon: Icon; tone: TileTone; title: string; sub: string }

const MODE: Record<string, string> = { instant: "Instant booking", scheduled: "Scheduled booking" };
const TRAVEL: Record<string, string> = { cab: "Cab", auto: "Auto", ambulance: "Ambulance", own_vehicle: "Own vehicle" };

/** Which of the other Rekha screens make sense for this booking right now. */
function actionRows(b: RkBooking, rated: boolean | undefined): ActionRow[] {
  const cat = categorize(b);
  const confirmed = b.status === "confirmed";
  const ended = ENDED_VISIT.includes(b.visitStatus);
  const long = (b.durationMinutes ?? 0) > 480 || (b.expectedHours ?? 0) > 8;
  const rows: (ActionRow | false)[] = [
    confirmed && (cat === "active" || (cat === "upcoming" && b.hasWorker)) && { route: "RekhaTracking", icon: "map-marker-path", tone: "teal", title: "Live visit progress", sub: "Where your visit is, step by step" },
    confirmed && b.hasWorker && { route: "RekhaChat", icon: "message-text-outline", tone: "blue", title: "Message your worker", sub: "Chat inside Oeja, your number stays private" },
    cat === "active" && { route: "RekhaQr", icon: "qrcode-scan", tone: "indigo", title: "Hospital payment requests", sub: "Check a QR before anyone is paid" },
    !!b.finalBill && { route: "RekhaBill", icon: "receipt-text-outline", tone: "amber", title: "Final bill", sub: "Time worked and amount due" },
    confirmed && b.hasWorker && (cat === "active" || cat === "completed") && { route: "RekhaReports", icon: "file-document-outline", tone: "purple", title: "Reports and visit photos", sub: "Slips, reports and receipts from the visit" },
    cat === "active" && long && { route: "RekhaHandover", icon: "swap-horizontal", tone: "orange", title: "Worker handover", sub: "Change worker on a long visit" },
    confirmed && b.hasWorker && ended && rated === false && { route: "RekhaRating", icon: "star-outline", tone: "amber", title: "Rate your worker", sub: "Tell us how the visit went" },
    confirmed && b.hasWorker && { route: "RekhaComplaint", icon: "message-alert-outline", tone: "pink", title: "Report a problem", sub: "Raise a complaint with Oeja" }
  ];
  return rows.filter((r): r is ActionRow => !!r && isKnownRoute(r.route));
}

export function RekhaBookingDetailsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const bookingId: string | undefined = typeof route.params?.bookingId === "string" ? route.params.bookingId : undefined;
  const go = (name: string, params?: object) => navigation.navigate(name as never, params as never);

  const bookingQ = useBookingDetail(bookingId);
  const b = bookingQ.data;
  const timelineQ = useBookingTimeline(bookingId, b?.status === "confirmed");
  const paymentQ = usePaymentStatus(bookingId, !!b && b.status !== "pending_payment");
  const names = usePatientNames();
  const cancel = useCancelBooking();
  const [sheet, setSheet] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelled, setCancelled] = useState(false);

  const now = Date.now();
  const status = b ? displayStatus(b, now) : null;
  const category = b ? categorize(b, now) : null;
  const eligibility = b ? cancelEligibility(b, now) : null;
  const rows = useMemo(() => (b ? actionRows(b, timelineQ.data?.rated) : []), [b, timelineQ.data?.rated]);
  const reassigning = !!b && b.status === "confirmed" && !b.hasWorker && !!timelineQ.data?.steps.some((s) => s.key === "worker_cancelled_accepted");
  const notFound = bookingQ.isError && (toApiError(bookingQ.error).status === 404);

  const refresh = () => { void bookingQ.refetch(); void timelineQ.refetch(); void paymentQ.refetch(); };

  const confirmCancel = () => {
    if (!b) return;
    setCancelError("");
    cancel.mutate(b.id, {
      onSuccess: () => { setCancelled(true); setSheet(false); },
      onError: (error) => {
        const e = toApiError(error);
        if (e.code === "INSTANT_BOOKING_NO_CANCEL") setCancelError("Instant bookings cannot be cancelled after confirmation. Please contact Oeja support.");
        else if (e.status === 404) setCancelError("This booking can no longer be cancelled. The visit may already have started.");
        else setCancelError(e.message);
      }
    });
  };

  const footer = !b ? undefined : b.status === "pending_payment" && category === "upcoming" ? (
    <ActionButton label="Complete payment" icon="credit-card-outline" onPress={() => go("RekhaPayment", { bookingId: b.id })} />
  ) : category === "active" ? (
    <EmergencyBar onAlert={isKnownRoute("RekhaEmergency") ? () => go("RekhaEmergency", { bookingId: b.id }) : undefined} />
  ) : undefined;

  return (
    <RefreshableScreen onRefresh={refresh} refreshing={bookingQ.isRefetching} footer={footer}>
      <PageHeader title="Booking details" />
      {!bookingId ? (
        <DataState empty emptyMessage="No booking selected." />
      ) : bookingQ.isLoading ? (
        <SkeletonList count={2} />
      ) : (
        <DataState error={bookingQ.isError && !notFound} onRetry={() => bookingQ.refetch()} empty={!b} emptyMessage="We could not find this booking. It may belong to another account.">
          {b && status && (
            <>
              {cancelled && (
                <View style={[styles.banner, { backgroundColor: ui.greenBg }]}>
                  <MaterialCommunityIcons name="check-circle-outline" size={22} color={ui.green} />
                  <Text style={styles.bannerText}>Your cancellation was sent to Oeja.{b.totalPaise !== null && b.status === "cancelled" ? " If you had paid, the refund status will show under Payment below." : ""}</Text>
                </View>
              )}

              <Card style={styles.card}>
                <View style={styles.head}>
                  <Text style={styles.title}>{serviceName(b)}</Text>
                  <Pill label={status.label} tone={status.tone} />
                </View>
                <InfoRow label="Hospital" value={b.hospitalName} />
                <InfoRow label="Department" value={b.department} />
                <InfoRow label="Address" value={b.hospitalAddress} />
                <InfoRow label="Gates" value={b.gates.join(", ")} />
                <InfoRow label="When" value={whenText(b)} strong />
                <InfoRow label="Patient" value={names.data?.[b.patientId]} />
                <InfoRow label="Booking type" value={MODE[b.bookingMode]} />
                <InfoRow label="Pickup" value={b.pickup} />
                <InfoRow label="Drop" value={b.drop} />
                <InfoRow label="Travel" value={TRAVEL[b.travelMode]} />
                <InfoRow label="Notes" value={b.notes} />
              </Card>

              <StateNotice booking={b} reassigning={reassigning} now={now} />

              {b.hasWorker && b.status === "confirmed" && (
                <>
                  <SectionTitle>Your Rekha worker</SectionTitle>
                  <WorkerCard worker={b.worker}>
                    {isKnownRoute("RekhaChat") && <ActionButton label="Message worker" icon="message-text-outline" tone="outline" onPress={() => go("RekhaChat", { bookingId: b.id })} />}
                  </WorkerCard>
                  <View style={styles.gap} />
                  <MeetingCodeCard bookingId={b.id} status={b.status} visitStatus={b.visitStatus} hasWorker={b.hasWorker} />
                </>
              )}

              <SectionTitle>Price and payment</SectionTitle>
              <Card style={styles.card}>
                {b.components.map((c, i) => <InfoRow key={`${c.label}-${i}`} label={c.label} value={rupees(c.amountPaise)} />)}
                <InfoRow label="Total charged at booking" value={rupees(b.totalPaise)} strong />
                {b.estimatedFullTotalPaise !== null && b.estimatedFullTotalPaise !== b.totalPaise && <InfoRow label="Estimated full cost" value={rupees(b.estimatedFullTotalPaise)} />}
                <Text style={styles.small}>The price was fixed when you booked and does not change.</Text>
                {paymentQ.data?.payments.map((p, i) => (
                  <View key={i} style={styles.pay}>
                    <InfoRow label="Payment" value={`${paymentStateLabel(p)} · ${rupees(p.amountPaise)}`} />
                    {p.refundedAmountPaise > 0 && <InfoRow label="Refunded so far" value={rupees(p.refundedAmountPaise)} />}
                  </View>
                ))}
                {b.finalBill && (
                  <View style={styles.pay}>
                    <InfoRow label="Final bill" value={rupees(b.finalBill.totalPaise)} strong />
                    <InfoRow label="Paid upfront" value={rupees(b.finalBill.upfrontPaidPaise)} />
                    {b.finalBill.balanceDuePaise > 0 && <InfoRow label="Balance due" value={rupees(b.finalBill.balanceDuePaise)} />}
                  </View>
                )}
              </Card>

              {rows.length > 0 && (
                <>
                  <SectionTitle>More for this booking</SectionTitle>
                  <KitCard>
                    {rows.map((r, i) => (
                      <ListRow key={r.route} first={i === 0} icon={r.icon} tone={r.tone} title={r.title} sub={r.sub} subLines={2} tileSize={46} trailing={<Chevron />} onPress={() => go(r.route, { bookingId: b.id })} />
                    ))}
                  </KitCard>
                </>
              )}

              {eligibility && (
                <>
                  <SectionTitle>Cancellation</SectionTitle>
                  <Card style={styles.card}>
                    <View style={styles.cancelHead}>
                      <MaterialCommunityIcons name={eligibility.kind === "allowed" ? "information-outline" : "lock-outline"} size={22} color={eligibility.kind === "allowed" ? ui.primary : ui.muted} />
                      <Text style={styles.note}>{eligibility.note}</Text>
                    </View>
                    {eligibility.kind === "allowed" && !cancelled && (
                      <ActionButton label="Cancel booking" icon="close-circle-outline" tone="danger" onPress={() => { setCancelError(""); setSheet(true); }} />
                    )}
                  </Card>
                </>
              )}
              {b.createdAt !== null && <Text style={[styles.small, { textAlign: "center", marginTop: 16 }]}>Booked on {new Date(b.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} at {formatClock(b.createdAt)}</Text>}
            </>
          )}
        </DataState>
      )}

      <Sheet visible={sheet} onClose={() => !cancel.isPending && setSheet(false)}>
        <Text style={styles.sheetTitle}>Cancel this booking?</Text>
        <Text style={styles.note}>{eligibility?.kind === "allowed" ? eligibility.note : ""}</Text>
        {!!cancelError && <Text style={styles.error}>{cancelError}</Text>}
        <View style={styles.sheetButtons}>
          <ActionButton label="Yes, cancel booking" tone="dangerSolid" loading={cancel.isPending} onPress={confirmCancel} />
          <ActionButton label="Keep booking" tone="outline" disabled={cancel.isPending} onPress={() => setSheet(false)} />
        </View>
      </Sheet>
    </RefreshableScreen>
  );
}

/** Explains what is happening for bookings that have no worker yet, or that ended without a visit. */
function StateNotice({ booking: b, reassigning, now }: { booking: RkBooking; reassigning: boolean; now: number }) {
  let icon: Icon = "information-outline";
  let tint: string = ui.primaryTint;
  let text = "";
  if (b.status === "pending_payment") {
    if (b.expiresAt !== null && b.expiresAt <= now) { text = "The payment window ended, so this booking expired. Nothing was charged."; tint = ui.grey; }
    else { icon = "clock-outline"; tint = ui.amberBg; text = `Payment is pending${b.expiresAt ? ` until ${formatClock(b.expiresAt)}` : ""}. The booking is confirmed once payment is complete.`; }
  } else if (b.status === "expired") { text = "This booking expired before it was paid. Nothing was charged."; tint = ui.grey; }
  else if (b.status === "cancelled") { text = "This booking was cancelled."; tint = ui.grey; }
  else if (b.status === "unfulfilled") { icon = "account-off-outline"; tint = ui.redBg; text = "Oeja could not find a worker for this booking. Any amount you paid is refunded by Oeja, and the refund status appears under Price and payment."; }
  else if (b.status === "confirmed" && !b.hasWorker && !ENDED_VISIT.includes(b.visitStatus)) {
    icon = "account-search-outline";
    tint = ui.amberBg;
    text = reassigning
      ? "Your earlier worker is no longer available. Oeja is finding another worker for you. You do not need to do anything."
      : "Your booking is confirmed and Oeja is finding a worker. You will see their details here as soon as one accepts.";
  }
  if (!text) return null;
  return (
    <View style={[styles.banner, { backgroundColor: tint, marginTop: 14 }]}>
      <MaterialCommunityIcons name={icon} size={22} color={ui.textSoft} />
      <Text style={styles.bannerText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16 },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 6 },
  title: { flex: 1, fontSize: 19, fontWeight: "800", color: ui.text },
  banner: { flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 14, borderRadius: 16 },
  bannerText: { flex: 1, fontSize: 14.5, color: ui.textSoft, lineHeight: 21 },
  small: { fontSize: 12.5, color: ui.muted, marginTop: 6 },
  pay: { marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: ui.border },
  gap: { height: 12 },
  cancelHead: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginBottom: 12 },
  note: { flex: 1, fontSize: 14.5, color: ui.textSoft, lineHeight: 21 },
  sheetTitle: { fontSize: 20, fontWeight: "800", color: colors.text, marginBottom: 8 },
  error: { fontSize: 14.5, color: colors.danger, fontWeight: "700", marginTop: 10, lineHeight: 21 },
  sheetButtons: { gap: 10, marginTop: 16 }
});
