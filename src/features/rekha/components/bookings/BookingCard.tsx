import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card } from "@/components/ui";
import { Pill } from "@/components/kit/Parts";
import { displayStatus, type RkBooking } from "@/features/rekha/services/rekhaBookingsService";
import { rupees } from "@/features/rekha/services/rekhaService";
import { ui } from "@/theme/ui";
import { serviceName, whenText } from "./bookingFormat";

type Icon = keyof typeof MaterialCommunityIcons.glyphMap;

function Line({ icon, text }: { icon: Icon; text: string }) {
  if (!text) return null;
  return (
    <View style={styles.line}>
      <MaterialCommunityIcons name={icon} size={18} color={ui.muted} />
      <Text style={styles.lineText}>{text}</Text>
    </View>
  );
}

/** One booking: service, status, hospital, time, patient (when the account may see it), worker and price. */
export function BookingCard({ booking, patientName, onPress, children }: { booking: RkBooking; patientName?: string; onPress?: () => void; children?: React.ReactNode }) {
  const status = displayStatus(booking);
  const worker = booking.worker?.name ?? (booking.hasWorker ? "Worker assigned" : "");
  return (
    <Card style={styles.card}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${serviceName(booking)}, ${status.label}. Open details`} style={({ pressed }) => [styles.body, pressed && { opacity: 0.85 }]}>
        <View style={styles.head}>
          <Text style={styles.title} numberOfLines={2}>{serviceName(booking)}</Text>
          <Pill label={status.label} tone={status.tone} />
        </View>
        <Line icon="hospital-building" text={[booking.hospitalName, booking.department].filter(Boolean).join(" · ")} />
        <Line icon="calendar-clock" text={whenText(booking)} />
        <Line icon="account-outline" text={patientName ? `For ${patientName}` : ""} />
        <Line icon="account-heart-outline" text={worker ? `Worker: ${worker}` : ""} />
        <View style={styles.foot}>
          <Text style={styles.price}>{rupees(booking.totalPaise)}</Text>
          <View style={styles.more}>
            <Text style={styles.moreText}>View details</Text>
            <MaterialCommunityIcons name="chevron-right" size={20} color={ui.primary} />
          </View>
        </View>
      </Pressable>
      {children ? <View style={styles.actions}>{children}</View> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 12, overflow: "hidden" },
  body: { padding: 16, gap: 8 },
  head: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  title: { flex: 1, fontSize: 17, fontWeight: "800", color: ui.text },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  lineText: { flex: 1, fontSize: 14.5, color: ui.textSoft, lineHeight: 20 },
  foot: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  price: { fontSize: 17, fontWeight: "800", color: ui.text },
  more: { flexDirection: "row", alignItems: "center" },
  moreText: { fontSize: 14, fontWeight: "700", color: ui.primary },
  actions: { paddingHorizontal: 16, paddingBottom: 16, gap: 10 }
});
