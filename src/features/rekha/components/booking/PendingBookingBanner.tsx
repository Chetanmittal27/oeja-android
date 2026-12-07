import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { useCancelPendingBooking } from "@/features/rekha/hooks/rekhaHooks";
import type { RekhaBooking } from "@/features/rekha/types/rekhaTypes";
import { getErrorMessage } from "@/services/api/apiError";
import { ui } from "@/theme/ui";
import { ActionButton, Notice } from "./BookingUi";
import { clock, useRemaining } from "./HoldCountdown";

/** A booking of this patient is still waiting for payment: offer to finish paying or to release it. */
export function PendingBookingBanner({ booking }: { booking: RekhaBooking }) {
  const navigation = useNavigation<any>();
  const cancel = useCancelPendingBooking();
  const remaining = useRemaining(booking.expiresAt);
  if (remaining === 0) return null;

  return (
    <Notice tone="warn" title="You have a booking waiting for payment" style={s.box}>
      <View style={s.body}>
        <Text style={s.text}>{booking.hospitalName || "Rekha booking"}{remaining !== null ? ` · ${clock(remaining)} left to pay` : ""}</Text>
        <ActionButton title="Continue to payment" icon="credit-card-outline" onPress={() => navigation.navigate("RekhaPayment", { bookingId: booking.id })} />
        <ActionButton title={cancel.isPending ? "Cancelling…" : "Cancel this booking"} tone="danger" disabled={cancel.isPending} onPress={() => cancel.mutate(booking.id)} />
        {cancel.isError ? <Text accessibilityRole="alert" style={s.error}>{getErrorMessage(cancel.error)}</Text> : null}
      </View>
    </Notice>
  );
}

const s = StyleSheet.create({
  box: { marginTop: 14 },
  body: { gap: 10, marginTop: 4 },
  text: { fontSize: 15.5, color: ui.text, fontWeight: "600" },
  error: { fontSize: 14.5, color: ui.red }
});
