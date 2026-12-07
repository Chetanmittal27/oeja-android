import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Chip } from "@/components/kit/Parts";
import { SectionLabel } from "@/components/ui";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { ActionButton, Field, Notice } from "@/features/rekha/components/visit/VisitParts";
import { visitError } from "@/features/rekha/components/visit/visitFormat";
import { useSubmitComplaint } from "@/features/rekha/hooks/rekhaVisitHooks";
import type { ComplaintCategory } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";

// Exactly the categories the backend accepts (models/RekhaComplaint.js). Anything else is a 500.
const CATEGORIES: { value: ComplaintCategory; label: string; hint?: string }[] = [
  { value: "late_arrival", label: "Lateness" },
  { value: "misconduct", label: "Misconduct" },
  { value: "billing_dispute", label: "Billing dispute" },
  { value: "fake_qr", label: "Suspicious QR", hint: "Treated as critical. Do not pay the QR code." },
  { value: "off_app_deal", label: "Off-app payment request", hint: "Treated as critical. Oeja never asks you to pay a worker directly." },
  { value: "other", label: "Other" }
];

export function RekhaComplaintScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaComplaint">>();
  const bookingId = params?.bookingId;
  const submit = useSubmitComplaint(bookingId);
  const [category, setCategory] = useState<ComplaintCategory>("other");
  const [text, setText] = useState("");
  const chosen = CATEGORIES.find((c) => c.value === category);
  const ok = text.trim().length > 0;

  return (
    <VisitFrame title="Report a problem" bookingId={bookingId}>
      {() => submit.data ? (
        <>
          <Notice tone="success" title="Complaint received">
            Oeja operations will review it.{submit.data.reference ? ` Reference: ${submit.data.reference.slice(-8).toUpperCase()}.` : ""} There is no way to follow its progress in the app yet.
          </Notice>
          <View style={styles.gap}><ActionButton label="Report another problem" tone="outline" onPress={() => { submit.reset(); setText(""); setCategory("other"); }} /></View>
        </>
      ) : (
        <>
          <Notice>For an emergency call 112 first. Complaints are reviewed by Oeja operations.</Notice>
          <SectionLabel>What happened?</SectionLabel>
          <View style={styles.chips}>
            {CATEGORIES.map((c) => <Chip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} />)}
          </View>
          {chosen?.hint ? <Text style={styles.hint}>{chosen.hint}</Text> : null}
          <Field label="Describe the problem" value={text} onChangeText={setText} multiline maxLength={2000} placeholder="What happened, and when?" style={styles.area} />
          <Text style={styles.count}>{text.length}/2000</Text>
          {submit.isError ? <Notice tone="danger">{visitError(submit.error, "The complaint could not be sent. Check the description and try again.")}</Notice> : null}
          <View style={styles.gap}><ActionButton label="Submit complaint" busy={submit.isPending} disabled={!ok} onPress={() => submit.mutate({ category, description: text })} /></View>
        </>
      )}
    </VisitFrame>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  hint: { fontSize: 14, color: colors.dangerDark, marginTop: 10, lineHeight: 20 },
  area: { minHeight: 140, textAlignVertical: "top" },
  count: { fontSize: 12, color: colors.muted, textAlign: "right", marginTop: 4 },
  gap: { marginTop: 16 }
});
