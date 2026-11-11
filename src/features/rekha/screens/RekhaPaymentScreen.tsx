import React, { useEffect, useRef, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Card, SectionTitle } from "@/components/kit/Parts";
import { PrimaryButton, Screen, TopBar } from "@/components/kit/ScreenFrame";
import { COUPON_CODE, priceBreakdown, useBookingStore } from "@/features/rekha/store/bookingStore";
import { useFamilyStore } from "@/features/profile/store/familyStore";
import { ui } from "@/theme/ui";
import { createDemoBooking } from "@/features/rekha/services/rekhaService";

export function RekhaPaymentScreen() {
  const navigation = useNavigation<any>();
  const b = useBookingStore();
  const member = useFamilyStore((s) => s.members.find((m) => m.id === b.memberId));
  const p = priceBreakdown(b.duration, b.couponApplied);

  const [paying, setPaying] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Demo only: no money is taken. Replace with a Razorpay/UPI intent created by your backend.
  // (Alert.alert does nothing on web, so the confirmation is an in-screen dialog instead.)
  function pay() {
    if (paying || bookingId) return;
    setPaying(true);
    timer.current = setTimeout(async () => {
      const booking = await createDemoBooking({
        memberId: b.memberId,
        hospital: b.hospital,
        date: b.date,
        arrivalTime: b.time,
        duration: b.duration,
        notes: b.notes
      });
      setPaying(false);
      setBookingId(booking.bookingId);
    }, 900);
  }

  const trackVisit = () => {
    setBookingId(null);
    navigation.navigate("RekhaTracking");
  };
  const backHome = () => {
    setBookingId(null);
    navigation.navigate("MainTabs");
  };

  return (
    <Screen header={<TopBar title="Review & pay" />} footer={<PrimaryButton title={paying ? "Processing…" : `Pay ₹${p.total}`} onPress={pay} disabled={paying} />}>
      <Card style={{ padding: 14 }}>
        <View style={styles.sumRow}>
          <View style={styles.sumIcon}><MaterialCommunityIcons name="account-multiple-outline" size={24} color="#12948E" /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.sumTitle}>Rekha · {b.duration === "full-day" ? "Full day" : "Half day"}</Text>
            <Text style={styles.sumSub}>{b.dateLabel} · {b.time} · {b.hospital.split(",")[0]} Gate 2</Text>
          </View>
        </View>
        <View style={styles.tags}>
          <View style={styles.tag}><Text style={styles.tagText}>For {member?.name.split(" ")[0]}, {member?.age}</Text></View>
          <View style={styles.tag}><Text style={styles.tagText}>Cardiology OPD</Text></View>
        </View>
      </Card>

      {b.couponApplied ? (
        <View style={styles.coupon}>
          <MaterialCommunityIcons name="gift-outline" size={26} color={ui.green} />
          <View style={{ flex: 1 }}>
            <Text style={styles.couponTitle}>{COUPON_CODE} applied</Text>
            <Text style={styles.couponSub}>You save ₹{p.offer}</Text>
          </View>
          <Pressable onPress={() => b.set({ couponApplied: false })} accessibilityRole="button"><Text style={styles.remove}>Remove</Text></Pressable>
        </View>
      ) : (
        <Pressable onPress={() => b.set({ couponApplied: true })} style={styles.coupon} accessibilityRole="button">
          <MaterialCommunityIcons name="ticket-percent-outline" size={26} color={ui.primary} />
          <Text style={[styles.couponTitle, { color: ui.primary, flex: 1 }]}>Apply {COUPON_CODE}</Text>
        </Pressable>
      )}

      <Card style={{ marginTop: 14, paddingHorizontal: 16, paddingVertical: 6 }}>
        <PriceRow label="Visit fee" value={`₹${p.fee}`} />
        {p.offer > 0 && <PriceRow label="Offer" value={`- ₹${p.offer}`} green />}
        <PriceRow label="GST (18%)" value={`₹${p.gst}`} />
        <PriceRow label="To pay" value={`₹${p.total}`} bold last />
      </Card>

      <SectionTitle>Pay with</SectionTitle>
      {([
        { key: "upi", title: "UPI app", sub: "GPay, PhonePe, Paytm, BHIM", badge: "UPI" },
        { key: "card", title: "Card / Netbanking", sub: "via Razorpay", icon: "wallet-outline" }
      ] as const).map((m) => {
        const on = b.payMethod === m.key;
        return (
          <Pressable key={m.key} onPress={() => b.set({ payMethod: m.key })} style={[styles.method, on && styles.methodOn]} accessibilityRole="radio" accessibilityState={{ selected: on }}>
            <View style={[styles.radio, on && styles.radioOn]}>{on && <View style={styles.radioDot} />}</View>
            <View style={styles.methodIcon}>
              {"badge" in m ? <Text style={styles.upi}>{m.badge}</Text> : <MaterialCommunityIcons name="wallet-outline" size={22} color={ui.primary} />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.methodTitle}>{m.title}</Text>
              <Text style={styles.methodSub}>{m.sub}</Text>
            </View>
          </Pressable>
        );
      })}

      <View style={styles.info}>
        <MaterialCommunityIcons name="information-outline" size={20} color={ui.primary} />
        <Text style={styles.infoText}>Free cancellation up to 6 h before. Extra time billed ₹30 per 30 min.</Text>
      </View>

      <Modal transparent animationType="fade" visible={bookingId !== null} onRequestClose={trackVisit}>
        <View style={styles.backdrop}>
          <View style={styles.dialog}>
            <View style={styles.okCircle}><MaterialCommunityIcons name="check" size={38} color={ui.green} /></View>
            <Text style={styles.dialogTitle}>Payment successful</Text>
            <Text style={styles.dialogSub}>Booking {bookingId} confirmed for {member?.name.split(" ")[0] ?? "your family member"}</Text>
            <View style={styles.dialogBox}>
              <View style={styles.dialogRow}><Text style={styles.dialogKey}>Rekha · {b.duration === "full-day" ? "Full day" : "Half day"}</Text><Text style={styles.dialogVal}>₹{p.total}</Text></View>
              <Text style={styles.dialogMeta}>{b.dateLabel} · {b.time} · {b.hospital.split(",")[0]} Gate 2</Text>
              <Text style={styles.dialogMeta}>{b.payMethod === "upi" ? "Paid via UPI" : "Paid via Card / Netbanking"}</Text>
            </View>
            <Text style={styles.dialogDemo}>Demo only — no money was charged.</Text>
            <PrimaryButton title="Track visit" onPress={trackVisit} />
            <Pressable onPress={backHome} style={styles.dialogLink} accessibilityRole="button"><Text style={styles.dialogLinkText}>Back to home</Text></Pressable>
          </View>
        </View>
      </Modal>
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
