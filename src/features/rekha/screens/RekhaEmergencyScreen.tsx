import React, { useState } from "react";
import { Alert, Linking, StyleSheet, Text, View } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, SectionLabel } from "@/components/ui";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { ActionButton, Check, Field, Notice } from "@/features/rekha/components/visit/VisitParts";
import { label, visitError } from "@/features/rekha/components/visit/visitFormat";
import { useRaiseEmergency } from "@/features/rekha/hooks/rekhaVisitHooks";
import type { VisitBooking } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";

const dial = (number: string) => void Linking.openURL(`tel:${number}`).catch(() => Alert.alert("Could not open the dialer", `Please dial ${number} from your phone.`));

/** Emergency during a Rekha visit. The call buttons need no form; the Oeja alert is separate from the dashboard volunteer SOS. */
export function RekhaEmergencyScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaEmergency">>();
  return (
    <VisitFrame title="Emergency" bookingId={params?.bookingId}>
      {(booking) => <Body booking={booking} />}
    </VisitFrame>
  );
}

function Body({ booking }: { booking: VisitBooking }) {
  const alertOps = useRaiseEmergency(booking.id);
  const [called, setCalled] = useState(false);
  const [note, setNote] = useState("");
  const confirmed = alertOps.data?.status;

  return (
    <>
      <Card style={styles.call}>
        <Text style={styles.callTitle}>In danger or the patient is unwell?</Text>
        <Text style={styles.callText}>Call emergency services first. Then tell Oeja below.</Text>
        <ActionButton label="Call 112 now" icon="phone-in-talk" tone="danger" onPress={() => dial("112")} />
        <ActionButton label="Call ambulance 108" icon="ambulance" tone="dangerOutline" onPress={() => dial("108")} />
      </Card>

      <SectionLabel>Tell Oeja operations</SectionLabel>
      <Text style={styles.text}>This alerts the Oeja safety desk and the assigned worker for this booking. It does not call an ambulance or emergency services for you.</Text>
      {booking.hasActiveEmergency && !confirmed ? <Notice tone="warn">An emergency alert is already active for this booking. You can send another if things have changed.</Notice> : null}
      <Check checked={called} onChange={setCalled}>I have already called emergency services</Check>
      <Field label="Note (optional)" value={note} onChangeText={setNote} multiline maxLength={1500} placeholder="What is happening? Where is the patient?" style={styles.note} />
      {alertOps.isError ? (
        <Notice tone="danger" title="Alert not sent">{visitError(alertOps.error, "We could not reach Oeja.")} Call 112 now. Do not wait for this alert.</Notice>
      ) : null}
      {confirmed ? (
        <Notice tone="success" title="Alert recorded by Oeja">Status: {label(confirmed)}. This does not mean help is on the way. If it is urgent, call 112.</Notice>
      ) : null}
      <View style={styles.gap}>
        <ActionButton label={alertOps.isError ? "Try sending again" : "Alert Oeja operations"} icon="bell-alert-outline" tone="danger" busy={alertOps.isPending} onPress={() => alertOps.mutate({ called, note: note.trim() })} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  call: { padding: 16, gap: 12, borderColor: colors.danger, borderWidth: 1.5, backgroundColor: colors.dangerLight },
  callTitle: { fontSize: 20, fontWeight: "800", color: colors.dangerDark },
  callText: { fontSize: 15, color: colors.dangerDark, lineHeight: 22 },
  text: { fontSize: 14.5, color: colors.textMuted, lineHeight: 21 },
  note: { minHeight: 96, textAlignVertical: "top" },
  gap: { marginTop: 14 }
});
