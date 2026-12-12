import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Pill } from "@/components/kit/Parts";
import { TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { RekhaCompletionModal } from "@/features/rekha/components/booking/RekhaCompletionModal";
import { ActionButton, BookingFrame, Heading, Notice, sharedStyles as c } from "@/features/rekha/components/booking/BookingUi";
import { Row, SERVICE_LABEL, TRAVEL_LABEL } from "@/features/rekha/components/booking/SummaryParts";
import { useRekhaBooking, useRekhaPatients, useRekhaPaymentStatus } from "@/features/rekha/hooks/rekhaHooks";
import { bookingRef, formatDate, formatMinutes, formatSlot, rupees } from "@/features/rekha/services/rekhaService";
import type { RekhaBooking, RekhaPaymentState, RekhaServiceType } from "@/features/rekha/types/rekhaTypes";
import { ui } from "@/theme/ui";

const PAYMENT_LABEL: Record<string, string> = { captured: "Paid", partially_refunded: "Partly refunded", refunded: "Refunded", refund_pending: "Refund in progress" };

function paymentSummary(status: RekhaPaymentState | undefined): { label: string; paid: number | null } {
  const row = status?.payments.find((p) => p.capturedAmountPaise > 0 || p.captureState === "captured");
  if (!row) return { label: "Not available", paid: null };
  return { label: PAYMENT_LABEL[row.state] ?? "Paid", paid: row.capturedAmountPaise || row.amountPaise };
}

function assignmentSummary(b: RekhaBooking): string {
  if (b.helper) return `Assigned: ${b.helper.name}`;
  if (b.status === "unfulfilled" || b.assignmentState === "unfulfilled") return "No companion could be assigned. Your payment is refunded in full.";
  if (b.assignmentState === "offered") return "A companion has been asked to take your visit. Waiting for them to accept.";
  return b.selectedHelperName ? `Asking ${b.selectedHelperName} first, then other companions if needed.` : "Finding a Rekha companion for you.";
}

/** Shown only for a booking the backend reports as confirmed. */
export function RekhaConfirmationScreen({ route, navigation }: NativeStackScreenProps<AppStackParamList, "RekhaConfirmation">) {
  const open = useOpenRoute();
  const focused = useIsFocused();
  const bookingId = typeof route.params?.bookingId === "string" ? route.params.bookingId : undefined;
  const q = useRekhaBooking(bookingId);
  const patients = useRekhaPatients();
  const payment = useRekhaPaymentStatus(bookingId);
  const booking = q.data;
  const confirmed = booking?.status === "confirmed";
  const pay = paymentSummary(payment.data);
  const patientName = patients.data?.find((p) => p.id === booking?.patientId)?.name;

  return (
    <BookingFrame
      header={<TopBar title={confirmed ? "Booking confirmed" : "Booking"} leading="none" />}
      footer={
        confirmed && bookingId ? (
          <>
            <ActionButton title="View booking details" icon="file-document-outline" onPress={() => open("RekhaBookingDetails", { bookingId })} />
            <ActionButton title="Track booking" icon="map-marker-path" tone="outline" onPress={() => open("RekhaTracking", { bookingId })} />
            <View style={s.pair}>
              <View style={s.flex}><ActionButton title="My bookings" tone="outline" onPress={() => open("RekhaBookings")} /></View>
              <View style={s.flex}><ActionButton title="Home" tone="outline" onPress={() => open("Home")} /></View>
            </View>
          </>
        ) : undefined
      }
    >
      {focused && bookingId && confirmed && route.params?.showCompletion === true && (
        <RekhaCompletionModal bookingId={bookingId} />
      )}
      <DataState loading={!bookingId ? false : q.isLoading} error={q.isError && !booking} empty={!booking && !q.isLoading && !q.isError} emptyMessage="We could not find this booking." onRetry={() => q.refetch()}>
        {booking && !confirmed ? (
          <View style={s.guard}>
            <Notice tone="warn" title="This booking is not confirmed yet">
              {booking.status === "pending_payment" ? "Payment has not been confirmed. Finish paying while your booking is held." : `The booking status is "${booking.status.replace(/_/g, " ")}".`}
            </Notice>
            {booking.status === "pending_payment" ? <ActionButton title="Go to payment" onPress={() => navigation.replace("RekhaPayment", { bookingId: booking.id })} /> : null}
            <ActionButton title="My bookings" tone="outline" onPress={() => open("RekhaBookings")} />
            <ActionButton title="Return to home" tone="outline" onPress={() => open("Home")} />
          </View>
        ) : null}

        {booking && confirmed ? (
          <View style={s.stack}>
            <View style={s.hero}>
              <View style={s.tick}><MaterialCommunityIcons name="check" size={44} color={ui.card} /></View>
              <Text style={s.heroTitle}>Your Rekha is booked</Text>
              <Text style={s.heroRef}>Booking ref {bookingRef(booking.id)}</Text>
              <Pill label="Confirmed" tone="green" />
            </View>

            <Heading>Visit</Heading>
            <View style={c.card}>
              <Row label="Patient" value={patientName ?? "—"} />
              <Row label="Service" value={SERVICE_LABEL[booking.serviceType as RekhaServiceType] ?? booking.serviceType.replace(/_/g, " ")} />
              {booking.hospitalName ? <Row label="Hospital" value={booking.hospitalName} /> : null}
              {booking.department ? <Row label="Department" value={booking.department} /> : null}
              <Row label="Date and time" value={booking.date ? `${formatDate(booking.date)}, ${formatSlot(booking.slotStart)}` : "—"} />
              <Row label="Duration" value={booking.expectedHours ? `${booking.expectedHours} h` : formatMinutes(booking.durationMinutes)} />
              {booking.pickupText ? <Row label="Pick-up" value={booking.pickupText} /> : null}
              {booking.preferredTravelMode ? <Row label="Travel" value={TRAVEL_LABEL[booking.preferredTravelMode] ?? booking.preferredTravelMode} /> : null}
            </View>

            <Heading>Payment</Heading>
            <View style={c.card}>
              <Row label="Payment status" value={pay.label} />
              <Row label="Amount paid" value={rupees(pay.paid)} strong />
            </View>

            <Heading>Rekha companion</Heading>
            <View style={c.card}>
              <Text style={s.assign}>{assignmentSummary(booking)}</Text>
            </View>
          </View>
        ) : null}
      </DataState>
    </BookingFrame>
  );
}

const s = StyleSheet.create({
  flex: { flex: 1 },
  pair: { flexDirection: "row", gap: 10 },
  guard: { gap: 12, marginTop: 12 },
  stack: { marginTop: 8 },
  hero: { alignItems: "center", gap: 8, paddingVertical: 20 },
  tick: { width: 80, height: 80, borderRadius: 40, backgroundColor: ui.green, alignItems: "center", justifyContent: "center" },
  heroTitle: { fontSize: 26, fontWeight: "800", color: ui.text },
  heroRef: { fontSize: 16, color: ui.textSoft, fontWeight: "600" },
  assign: { fontSize: 16, lineHeight: 23, color: ui.text, fontWeight: "600" }
});
