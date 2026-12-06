import React from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Card, Pill, SectionTitle } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { DataState } from "@/components/ui";
import { useRekhaBooking, useRekhaPaymentStatus, useTargetBookingId } from "@/features/rekha/hooks/rekhaHooks";
import { formatClock, formatDate, formatSlot, rupees } from "@/features/rekha/services/rekhaService";
import { ui } from "@/theme/ui";

const STATUS: Record<string, { label: string; tone: "green" | "amber" | "red" | "grey" }> = {
  pending_payment: { label: "Payment pending", tone: "amber" },
  confirmed: { label: "Confirmed", tone: "green" },
  cancelled: { label: "Cancelled", tone: "red" },
  expired: { label: "Expired", tone: "red" },
  unfulfilled: { label: "Not fulfilled", tone: "red" }
};

export function RekhaPaymentScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const target = useTargetBookingId(route.params?.bookingId, (b) => b.status === "pending_payment");
  const bookingQ = useRekhaBooking(target.id);
  const paymentQ = useRekhaPaymentStatus(target.id);
  const b = bookingQ.data;
  const status = STATUS[b?.status ?? ""] ?? { label: b?.status || "Unknown", tone: "grey" as const };
  const pending = b?.status === "pending_payment";
  const heldUntil = pending && b?.expiresAt && b.expiresAt > Date.now() ? formatClock(b.expiresAt) : "";

  function pay() {
    // Payment orders are created by the backend for a Razorpay checkout. This app has no checkout SDK yet,
    // so no order is created and nothing is charged.
    Alert.alert("Online payment is not available yet", "This app cannot take payment yet, so nothing was charged. Your booking stays pending" + (heldUntil ? ` and the slot is held until ${heldUntil}` : "") + ". Please complete payment from the Oeja website.");
  }

  const footer = !b ? undefined : b.status === "confirmed" ? (
    <PrimaryButton title="Track visit" onPress={() => navigation.navigate("RekhaTracking", { bookingId: b.id })} />
  ) : pending ? (
    <PrimaryButton title={`Pay ${rupees(b.totalPaise)}`} onPress={pay} />
  ) : (
    <PrimaryButton title="Book again" onPress={() => navigation.navigate("BookRekha")} />
  );

  return (
    <Screen header={<TopBar title="Review & pay" />} footer={footer}>
      <DataState
        loading={target.loading || (!!target.id && bookingQ.isLoading)}
        error={target.error || bookingQ.isError}
        empty={!target.id || !b}
        emptyMessage="No booking is waiting for payment."
        onRetry={() => { void target.refetch(); void bookingQ.refetch(); }}
      >
        {b && (
          <>
            <Card style={{ padding: 14 }}>
              <View style={styles.sumRow}>
                <View style={styles.sumIcon}><MaterialCommunityIcons name="account-multiple-outline" size={24} color={ui.primary} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.sumTitle}>Rekha · {b.durationCode === "full_day" ? "Full day" : b.durationCode === "half_day" ? "Half day" : "Visit"}</Text>
                  <Text style={styles.sumSub}>{formatDate(b.date)} · {formatSlot(b.slotStart)}{b.hospitalName ? ` · ${b.hospitalName}` : ""}</Text>
                </View>
                <Pill label={status.label} tone={status.tone} />
              </View>
              {!!b.department && <View style={styles.tags}><View style={styles.tag}><Text style={styles.tagText}>{b.department}</Text></View></View>}
            </Card>

            <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 6 }}>
              {b.components.length === 0 && b.totalPaise === null && <Text style={[styles.pLabel, { paddingVertical: 14 }]}>The amount for this booking is not available.</Text>}
              {b.components.map((c, i) => <PriceRow key={`${c.label}-${i}`} label={c.label.replace(/^./, (m) => m.toUpperCase())} value={rupees(c.amountPaise)} />)}
              {b.totalPaise !== null && <PriceRow label={pending ? "To pay" : "Total"} value={rupees(b.totalPaise)} bold last />}
            </Card>

            {pending && (
              <View style={styles.info}>
                <MaterialCommunityIcons name="information-outline" size={20} color={ui.primary} />
                <Text style={styles.infoText}>
                  {heldUntil ? `Your slot is held until ${heldUntil}. ` : ""}Online payment is not available in this app yet, so nothing can be charged here. Complete payment from the Oeja website to confirm this booking.
                </Text>
              </View>
            )}

            {(paymentQ.data?.payments.length ?? 0) > 0 && (
              <>
                <SectionTitle>Payments</SectionTitle>
                <Card style={{ paddingHorizontal: 16, paddingVertical: 6 }}>
                  {paymentQ.data?.payments.map((p, i, all) => (
                    <PriceRow key={i} label={p.state.replace(/_/g, " ").replace(/^./, (m) => m.toUpperCase())} value={rupees(p.capturedAmountPaise || p.amountPaise)} last={i === all.length - 1} />
                  ))}
                </Card>
              </>
            )}
          </>
        )}
      </DataState>
    </Screen>
  );
}

function PriceRow({ label, value, green, bold, last }: { label: string; value: string; green?: boolean; bold?: boolean; last?: boolean }) {
  return (
    <View style={[styles.pRow, !last && styles.pDash]}>
      <Text style={[styles.pLabel, bold && styles.pBold]}>{label}</Text>
      <Text style={[styles.pValue, green && { color: ui.green }, bold && styles.pBold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  sumRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  sumIcon: { width: 48, height: 48, borderRadius: 14, backgroundColor: "#DDF3F0", alignItems: "center", justifyContent: "center" },
  sumTitle: { fontSize: 17, fontWeight: "800", color: ui.text },
  sumSub: { fontSize: 12.5, color: ui.muted, marginTop: 2 },
  tags: { flexDirection: "row", gap: 8, marginTop: 12 },
  tag: { backgroundColor: ui.grey, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 },
  tagText: { fontSize: 13, color: ui.textSoft, fontWeight: "500" },
  coupon: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 14, padding: 14, borderRadius: 16, backgroundColor: "#F1FAF5", borderWidth: 1.5, borderStyle: "dashed", borderColor: "#A9DBC0" },
  couponTitle: { fontSize: 17, fontWeight: "800", color: ui.green },
  couponSub: { fontSize: 13.5, color: ui.green, marginTop: 1 },
  remove: { fontSize: 14.5, fontWeight: "700", color: ui.red },
  pRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 14 },
  pDash: { borderBottomWidth: 1, borderBottomColor: "#E9EDF5", borderStyle: "dashed" },
  pLabel: { fontSize: 15.5, color: ui.textSoft },
  pValue: { fontSize: 15.5, fontWeight: "700", color: ui.text },
  pBold: { fontSize: 17, fontWeight: "800", color: ui.text },
  method: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16, backgroundColor: "#fff", borderWidth: 1, borderColor: ui.border, marginBottom: 10 },
  methodOn: { backgroundColor: "#F1F6FE", borderColor: ui.primary, borderWidth: 1.5 },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: "#C5CEDF", alignItems: "center", justifyContent: "center" },
  radioOn: { borderColor: ui.primary },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: ui.primary },
  methodIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: "#F3F5FA", alignItems: "center", justifyContent: "center" },
  upi: { fontSize: 12, fontWeight: "800", color: ui.textSoft },
  methodTitle: { fontSize: 17, fontWeight: "700", color: ui.text },
  methodSub: { fontSize: 13, color: ui.muted, marginTop: 1 },
  info: { flexDirection: "row", gap: 10, backgroundColor: "#EAF0FB", borderRadius: 14, padding: 14, marginTop: 4 },
  infoText: { flex: 1, fontSize: 13, color: ui.textSoft, lineHeight: 18 },
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.55)", alignItems: "center", justifyContent: "center", padding: 22 },
  dialog: { width: "100%", maxWidth: 400, backgroundColor: "#fff", borderRadius: 24, padding: 22, alignItems: "stretch" },
  okCircle: { alignSelf: "center", width: 72, height: 72, borderRadius: 36, backgroundColor: "#E3F5EA", alignItems: "center", justifyContent: "center" },
  dialogTitle: { fontSize: 22, fontWeight: "800", color: ui.text, textAlign: "center", marginTop: 14 },
  dialogSub: { fontSize: 14.5, color: ui.muted, textAlign: "center", marginTop: 4 },
  dialogBox: { backgroundColor: "#F3F6FB", borderRadius: 16, padding: 14, marginTop: 16, gap: 4 },
  dialogRow: { flexDirection: "row", justifyContent: "space-between" },
  dialogKey: { fontSize: 15.5, fontWeight: "800", color: ui.text },
  dialogVal: { fontSize: 15.5, fontWeight: "800", color: ui.text },
  dialogMeta: { fontSize: 13, color: ui.muted },
  dialogDemo: { fontSize: 12.5, color: ui.muted, textAlign: "center", marginVertical: 14 },
  dialogLink: { alignItems: "center", paddingVertical: 14 },
  dialogLinkText: { fontSize: 15.5, fontWeight: "700", color: ui.primary }
});
