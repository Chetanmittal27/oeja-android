import { Alert, StyleSheet, Text, View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Card, DataState, PageHeader, PrimaryButton, Screen } from "@/components/ui";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useRekhaBookings } from "@/features/rekha/hooks/rekhaHooks";
import { formatSlot, rekhaService, rupees } from "@/features/rekha/services/rekhaService";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

export function RekhaBookingsScreen() {
  const open = useOpenRoute();
  const bookings = useRekhaBookings();
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  const cancel = useMutation({
    mutationFn: rekhaService.cancel,
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["rekha", uid] }),
        qc.invalidateQueries({ queryKey: ["patient", uid, "rekha"] }),
      ]);
    },
    onError: (error) => Alert.alert("Could not cancel booking", getErrorMessage(error)),
  });

  return (
    <Screen>
      <PageHeader title="My Rekha Bookings" />
      <PrimaryButton label="Book Rekha Help" onPress={() => open("BookRekha")} />
      <DataState loading={bookings.isLoading} error={bookings.isError} empty={!bookings.data?.length} emptyMessage="You have no Rekha bookings." onRetry={() => bookings.refetch()}>
        {bookings.data?.map((booking) => {
          const canCancel = booking.status === "pending_payment" || (booking.status === "confirmed" && booking.bookingMode !== "instant");
          const unread = booking.chatUnreadCount;
          return (
            <Card key={booking.id} style={styles.card}>
              <Text style={styles.title}>{booking.hospitalName || "Rekha booking"}</Text>
              <Text style={styles.text}>{[booking.date.split("-").reverse().join("-"), booking.slotStart && formatSlot(booking.slotStart), booking.department].filter(Boolean).join(" · ")}</Text>
              <Text style={styles.text}>{booking.status.replace(/_/g, " ")}{booking.totalPaise !== null ? ` · ${rupees(booking.totalPaise)}` : ""}</Text>
              {booking.helper && <Text style={styles.text}>Assigned worker {booking.helper.name}</Text>}
              <View style={styles.buttons}>
                <PrimaryButton label="Details" onPress={() => open(booking.status === "pending_payment" ? "RekhaPayment" : "RekhaTracking", { bookingId: booking.id })} />
                {booking.chatMode !== "waiting" && <PrimaryButton
                  label={`${booking.chatMode === "read_only" ? "View chat history" : "Open chat"}${unread ? ` · ${unread} unread` : ""}`}
                  variant="outline" onPress={() => open("RekhaChat", { bookingId: booking.id })} />}
                {canCancel && <PrimaryButton label="Cancel booking" variant="outline" onPress={cancel.isPending ? undefined : () => {
                  Alert.alert("Cancel booking?", "This sends your cancellation to Oeja.", [
                    { text: "Keep booking", style: "cancel" },
                    { text: "Cancel booking", style: "destructive", onPress: () => cancel.mutate(booking.id) },
                  ]);
                }} />}
              </View>
            </Card>
          );
        })}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, padding: 14, gap: 8 },
  title: { color: colors.text, fontSize: 16, fontWeight: "800" },
  text: { color: colors.textMuted, fontSize: 14 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
