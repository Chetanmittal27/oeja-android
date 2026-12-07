import React, { useState } from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { Pill } from "@/components/kit/Parts";
import { Card } from "@/components/ui";
import { useQrAction } from "@/features/rekha/hooks/rekhaVisitHooks";
import type { ChatMessage, QrAction } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";
import { ChatAttachment } from "./ChatAttachment";
import { ActionButton, Field, KeyValue, Notice } from "./VisitParts";
import { formatDateTime, rupees, visitError } from "./visitFormat";

const STATUS: Record<string, { text: string; tone: "amber" | "green" | "red" | "grey" }> = {
  pending_approval: { text: "Waiting for your decision", tone: "amber" },
  approved_paid: { text: "Approved, reference recorded", tone: "green" },
  rejected: { text: "Rejected", tone: "grey" },
  flagged_fake_qr: { text: "Flagged as suspicious", tone: "red" }
};

const CONFIRM: Record<QrAction, { title: string; body: string; button: string; tone: "primary" | "danger" | "outline" }> = {
  approve: {
    title: "Record this approval?",
    body: "This records that you approve the request and saves the payment reference if you typed one. Oeja makes no transfer. Pay the hospital or lab yourself, directly in your own UPI app.",
    button: "Yes, record approval",
    tone: "primary"
  },
  reject: { title: "Reject this request?", body: "The worker is told this request was rejected. Nothing is paid.", button: "Yes, reject", tone: "outline" },
  flag_fake_qr: {
    title: "Report this as suspicious?",
    body: "Oeja opens a critical complaint about this QR code and the worker. Do not pay it. Use this if the payee name or amount looks wrong.",
    button: "Yes, report it",
    tone: "danger"
  }
};

export function QrRequestCard({ bookingId, message }: { bookingId: string; message: ChatMessage }) {
  const qr = message.qr;
  const act = useQrAction(bookingId);
  const [confirming, setConfirming] = useState<QrAction | null>(null);
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [outcome, setOutcome] = useState<{ action: QrAction; complaintOpened: boolean } | null>(null);
  if (!qr) return null;

  const status = STATUS[qr.status] ?? { text: qr.status.replace(/_/g, " ") || "Unknown", tone: "grey" as const };
  const pending = qr.status === "pending_approval";

  function run(action: QrAction) {
    act.mutate(
      { messageId: message.id, action, paidReference: reference.trim(), flagReason: reason.trim() },
      { onSuccess: (r) => { setConfirming(null); setOutcome({ action, complaintOpened: r.complaintOpened }); }, onError: () => setConfirming(null) }
    );
  }

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>Payment request</Text>
        <Pill label={status.text} tone={status.tone} />
      </View>
      <KeyValue k="Payee" v={qr.payeeName || "Not provided"} strong />
      <KeyValue k="Amount" v={rupees(qr.amountPaise)} strong />
      {qr.purpose ? <KeyValue k="Purpose" v={qr.purpose} /> : null}
      {qr.payeeVpa ? <KeyValue k="UPI ID" v={qr.payeeVpa} /> : null}
      <KeyValue k="Requested by" v={message.senderName || "Worker"} />
      {message.createdAt ? <KeyValue k="Sent" v={formatDateTime(message.createdAt)} last={!qr.paidReference && !qr.flagReason} /> : null}
      {qr.paidReference ? <KeyValue k="Reference recorded" v={qr.paidReference} last={!qr.flagReason} /> : null}
      {qr.flagReason ? <KeyValue k="Reason reported" v={qr.flagReason} last /> : null}
      {qr.qrImageUrl ? <Image source={{ uri: qr.qrImageUrl }} style={styles.qrImage} resizeMode="contain" accessibilityLabel="QR code shown by the worker" /> : null}
      {qr.receiptUrl ? <ChatAttachment url={qr.receiptUrl} name="Receipt from the worker" mime="" /> : null}

      {outcome ? (
        <Notice tone={outcome.action === "flag_fake_qr" ? "warn" : "success"}>
          {outcome.action === "approve" ? "Approval recorded. No money was moved by Oeja."
            : outcome.action === "reject" ? "Request rejected."
            : outcome.complaintOpened ? "Reported as suspicious. Oeja has opened a complaint." : "Reported as suspicious."}
        </Notice>
      ) : null}
      {act.isError ? <Notice tone="danger">{visitError(act.error, "That did not go through. Please try again.")}</Notice> : null}

      {pending ? (
        confirming ? (
          <View style={styles.confirm}>
            <Notice tone={confirming === "flag_fake_qr" ? "danger" : "warn"} title={CONFIRM[confirming].title}>{CONFIRM[confirming].body}</Notice>
            <ActionButton label={CONFIRM[confirming].button} tone={CONFIRM[confirming].tone} busy={act.isPending} onPress={() => run(confirming)} />
            <ActionButton label="Go back" tone="outline" disabled={act.isPending} onPress={() => setConfirming(null)} />
          </View>
        ) : (
          <View style={styles.actions}>
            <Notice tone="warn" title="Oeja does not move money">
              Approve only records the payment reference. No transfer is made by Oeja. Never pay a QR code that the worker sent privately or that does not match the details above.
            </Notice>
            <Field label="Payment reference (optional)" value={reference} onChangeText={setReference} maxLength={100} autoCapitalize="characters" placeholder="UPI reference after you pay" />
            <Field label="Reason for reporting (optional)" value={reason} onChangeText={setReason} maxLength={300} placeholder="What looks wrong?" />
            <ActionButton label="Approve (record reference)" icon="check" onPress={() => setConfirming("approve")} />
            <ActionButton label="Reject" icon="close" tone="outline" onPress={() => setConfirming("reject")} />
            <ActionButton label="Flag as suspicious" icon="flag-outline" tone="dangerOutline" onPress={() => setConfirming("flag_fake_qr")} />
          </View>
        )
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginTop: 14, gap: 4 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 4, flexWrap: "wrap" },
  title: { fontSize: 18, fontWeight: "800", color: colors.text },
  qrImage: { width: "100%", height: 220, marginTop: 10, borderRadius: 12, backgroundColor: colors.surfaceMuted },
  actions: { gap: 10, marginTop: 6 },
  confirm: { gap: 10, marginTop: 6 }
});
