import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { PrimaryButton, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { env } from "@/config/env";
import { ActionButton, BookingFrame, Heading, Loading, Notice, sharedStyles as c } from "@/features/rekha/components/booking/BookingUi";
import { HoldCountdown, useRemaining } from "@/features/rekha/components/booking/HoldCountdown";
import { Row } from "@/features/rekha/components/booking/SummaryParts";
import { RekhaCompletionModal } from "@/features/rekha/components/booking/RekhaCompletionModal";
import { usePendingPaymentBooking, useRekhaBooking } from "@/features/rekha/hooks/rekhaHooks";
import { isCheckoutAvailable, NATIVE_CHECKOUT_MESSAGE } from "@/features/rekha/payment/checkout";
import { usePaymentFlow, type PaymentPhase } from "@/features/rekha/payment/usePaymentFlow";
import { formatDate, formatMinutes, formatSlot, rupees } from "@/features/rekha/services/rekhaService";
import { ui } from "@/theme/ui";

const BUSY: PaymentPhase[] = ["working", "checkout", "confirming"];
const TONE: Record<PaymentPhase, "info" | "warn" | "error" | "success"> = { idle: "info", working: "info", checkout: "info", confirming: "info", confirmed: "success", cancelled: "warn", failed: "error", blocked: "error", provider_unavailable: "error", closed: "error" };
const localPreview = __DEV__ && /^https?:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(?::\d+)?\//i.test(env.apiBaseUrl);

export function RekhaPaymentScreen() {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const paramId = typeof route.params?.bookingId === "string" ? (route.params.bookingId as string) : undefined;
  const pending = usePendingPaymentBooking();
  const bookingId = paramId ?? pending.booking?.id;

  if (!bookingId) {
    return (
      <BookingFrame header={<TopBar title="Payment" />}>
        {pending.loading ? <Loading /> : (
          <View style={s.empty}>
            <Notice title="No payment is waiting">You have no Rekha booking that needs payment right now.</Notice>
            <ActionButton title="My bookings" onPress={() => navigation.navigate("RekhaBookings" as never)} />
            <ActionButton title="Book Rekha" tone="outline" onPress={() => navigation.navigate("BookRekha")} />
          </View>
        )}
      </BookingFrame>
    );
  }
  return <PaymentBody bookingId={bookingId} />;
}

function PaymentBody({ bookingId }: { bookingId: string }) {
  const navigation = useNavigation<any>();
  const [preview, setPreview] = useState(false);
  const q = useRekhaBooking(bookingId);
  const booking = q.data;
  const flow = usePaymentFlow(bookingId, booking, q.refetch);
  const open = booking?.status === "pending_payment";
  const remaining = useRemaining(open ? booking?.expiresAt ?? null : null);
  const reserving = open && booking?.expiresAt === null;
  const checkoutReady = isCheckoutAvailable();

  // The success screen opens only when the backend itself reports the booking as confirmed.
  useEffect(() => {
    if (flow.phase === "confirmed" || booking?.status === "confirmed") {
      navigation.replace("RekhaConfirmation", { bookingId, showCompletion: true });
    }
  }, [flow.phase, booking?.status, bookingId, navigation]);

  // When the countdown ends, ask the backend what happened to the booking.
  useEffect(() => { if (remaining === 0) void q.refetch(); }, [remaining === 0]);

  const dead = !!booking && ["cancelled", "expired", "unfulfilled"].includes(booking.status);
  const ended = dead || flow.phase === "closed" || (open && remaining === 0 && !BUSY.includes(flow.phase));
  const busy = BUSY.includes(flow.phase);
  const canPay = open && !reserving && !ended && !busy && booking?.totalPaise != null && checkoutReady;
  const showCheck = !ended && (flow.phase === "confirming" || flow.phase === "cancelled" || flow.phase === "failed");
  const showPreview = localPreview && open && !ended && flow.phase === "provider_unavailable";

  return (
    <BookingFrame
      header={<TopBar title="Payment" subtitle="Secure checkout" />}
      footer={
        ended ? (
          <>
            <PrimaryButton title="Book again" onPress={() => navigation.navigate("BookRekha")} />
            <ActionButton title="My bookings" tone="outline" onPress={() => navigation.navigate("RekhaBookings" as never)} />
          </>
        ) : booking ? (
          <>
            {showCheck ? <ActionButton title={flow.canRetryVerify ? "Retry confirmation" : "Check payment status"} icon="refresh" tone="outline" disabled={busy} onPress={() => void flow.recheck()} /> : null}
            <PrimaryButton title={busy ? "Please wait…" : flow.phase === "provider_unavailable" ? "Try payment again" : `Pay ${rupees(booking.totalPaise)}`} onPress={() => void flow.pay()} disabled={!canPay} />
            {showPreview && <ActionButton title="Preview completion pop-up" tone="outline" onPress={() => setPreview(true)} />}
          </>
        ) : undefined
      }
    >
      {showPreview && preview && <RekhaCompletionModal />}
      <DataState loading={q.isLoading} error={q.isError && !booking} empty={!q.isLoading && !q.isError && !booking} emptyMessage="We could not find this booking." onRetry={() => q.refetch()}>
        {booking ? (
          <View style={s.stack}>
            {reserving ? <Notice title="Reserving your time">Please wait a moment while your slot is reserved.</Notice> : null}
            {open && remaining !== null && !ended ? <HoldCountdown remainingMs={remaining} /> : null}
            {dead && flow.phase !== "closed" ? <Notice tone="error" title={booking.status === "cancelled" ? "Booking cancelled" : "Booking expired"}>This booking can no longer be paid. Please book again.</Notice> : null}
            {!checkoutReady && open && !ended ? <Notice tone="error" title="Payment is not available in the app yet">{NATIVE_CHECKOUT_MESSAGE}</Notice> : null}
            {flow.message ? <Notice tone={TONE[flow.phase]}>{flow.message}</Notice> : null}

            <Heading>Amount to pay</Heading>
            <View style={c.card}>
              {booking.components.map((line) => <Row key={line.label} label={line.label} value={rupees(line.amountPaise)} />)}
              <View style={s.divider} />
              <Row label="Total" value={rupees(booking.totalPaise)} strong />
              {booking.estimatedFullPaise !== null && booking.estimatedFullPaise !== booking.totalPaise ? (
                <Text style={s.fine}>Estimated total for the whole booked time: {rupees(booking.estimatedFullPaise)}. The final bill depends on the actual time.</Text>
              ) : null}
            </View>

            <Heading>Your booking</Heading>
            <View style={c.card}>
              {booking.hospitalName ? <Row label="Hospital" value={booking.hospitalName} /> : null}
              {booking.department ? <Row label="Department" value={booking.department} /> : null}
              <Row label="When" value={booking.date ? `${formatDate(booking.date)}, ${formatSlot(booking.slotStart)}` : "—"} />
              <Row label="Length" value={booking.expectedHours ? `${booking.expectedHours} h` : formatMinutes(booking.durationMinutes)} />
            </View>
          </View>
        ) : null}
      </DataState>
    </BookingFrame>
  );
}

const s = StyleSheet.create({
  stack: { gap: 4, marginTop: 8 },
  empty: { gap: 12, marginTop: 12 },
  divider: { height: 1, backgroundColor: ui.border },
  fine: { fontSize: 14, lineHeight: 20, color: ui.textSoft }
});
