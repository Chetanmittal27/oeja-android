import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Pill } from "@/components/kit/Parts";
import { Card, DataState, SectionLabel } from "@/components/ui";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { ActionButton, Field, KeyValue, Notice } from "@/features/rekha/components/visit/VisitParts";
import { formatDateTime, label, visitError } from "@/features/rekha/components/visit/visitFormat";
import { useHandover, useReplacementCandidates, useRequestReplacement, useVisitShifts } from "@/features/rekha/hooks/rekhaVisitHooks";
import { ACTIVE_VISIT_STATUSES, type ShiftInfo, type VisitBooking } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";

const OPEN_SHIFT = ["active", "handover_pending", "overlap_in_progress"];
const SHIFT_TEXT: Record<string, string> = {
  active: "On duty",
  handover_pending: "Replacement chosen",
  overlap_in_progress: "Bedside overlap",
  handed_over: "Handed over"
};

export function RekhaHandoverScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaHandover">>();
  return (
    <VisitFrame title="Shift handover" bookingId={params?.bookingId}>
      {(booking) => <Body booking={booking} />}
    </VisitFrame>
  );
}

function Body({ booking }: { booking: VisitBooking }) {
  const shifts = useVisitShifts(booking.id);
  const list = shifts.data ?? [];
  const openShift = list.find((s) => OPEN_SHIFT.includes(s.status));
  // Eligible only while a worker is with the patient, and for long visits (or once a handover has already started).
  const visitActive = booking.status === "confirmed" && booking.hasHelper && ACTIVE_VISIT_STATUSES.includes(booking.visitStatus);
  const longVisit = (booking.expectedHours ?? 0) > 8 || list.length > 0;
  const eligible = visitActive && longVisit;

  return (
    <>
      <Notice title="Patient is never left alone">
        For visits longer than 8 hours the worker needs a break. Choose a replacement worker, or confirm that a family member is at the bedside, before the current worker leaves.
      </Notice>

      <SectionLabel>Shifts</SectionLabel>
      <DataState loading={shifts.isLoading} error={shifts.isError && !shifts.data} empty={list.length === 0} emptyMessage="No handover has started. The first shift is recorded when you choose a replacement worker." onRetry={() => void shifts.refetch()}>
        {list.map((s) => <ShiftCard key={s.id} s={s} />)}
      </DataState>

      {!eligible ? (
        <Notice tone="warn">
          {!booking.hasHelper ? "A worker is not assigned yet." : !visitActive ? "A handover is only possible while a worker is with the patient during the visit." : "A handover is for visits longer than 8 hours."}
        </Notice>
      ) : (
        <Actions booking={booking} openShift={openShift} />
      )}
    </>
  );
}

function ShiftCard({ s }: { s: ShiftInfo }) {
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title}>Shift {s.number}</Text>
        <Pill label={SHIFT_TEXT[s.status] ?? label(s.status)} tone={s.status === "handed_over" ? "grey" : s.status === "active" ? "green" : "amber"} />
      </View>
      <KeyValue k="Worker" v={s.workerName} />
      {s.replacementName ? <KeyValue k="Replacement" v={s.replacementName} /> : null}
      {s.startedAt ? <KeyValue k="Started" v={formatDateTime(s.startedAt)} last={!s.endedAt && !s.overlapEndsAt} /> : null}
      {s.overlapEndsAt && s.status === "overlap_in_progress" ? <KeyValue k="Overlap ends" v={formatDateTime(s.overlapEndsAt)} last={!s.endedAt} /> : null}
      {s.endedAt ? <KeyValue k="Ended" v={formatDateTime(s.endedAt)} last /> : null}
    </Card>
  );
}

function Actions({ booking, openShift }: { booking: VisitBooking; openShift?: ShiftInfo }) {
  const candidates = useReplacementCandidates(booking.serviceType, booking.helperId, true);
  const replace = useRequestReplacement(booking.id);
  const handover = useHandover(booking.id);
  const [picked, setPicked] = useState("");
  const [notes, setNotes] = useState("");
  const [confirm, setConfirm] = useState<"family" | "finish" | null>(null);
  const [done, setDone] = useState("");
  const overlapReady = openShift?.status === "overlap_in_progress";
  const replacementChosen = openShift?.status === "handover_pending" || overlapReady;

  return (
    <>
      <SectionLabel>Replacement worker</SectionLabel>
      {replacementChosen ? (
        <Notice tone="success">{openShift?.replacementName ? `${openShift.replacementName} is chosen as the replacement.` : "A replacement worker is chosen."} The replacement starts the bedside overlap when they arrive.</Notice>
      ) : (
        <DataState loading={candidates.isLoading} error={candidates.isError} empty={!candidates.data?.length} emptyMessage="No replacement workers are available right now." onRetry={() => void candidates.refetch()}>
          {candidates.data?.map((w) => (
            <Pressable key={w.id} accessibilityRole="radio" accessibilityState={{ selected: picked === w.id }} onPress={() => setPicked(w.id)} style={[styles.worker, picked === w.id && styles.workerOn]}>
              <Text style={styles.title}>{w.name}</Text>
              <Text style={styles.sub}>{[w.locality, w.ratingCount ? `${w.rating.toFixed(1)} stars (${w.ratingCount})` : "New", w.languages.slice(0, 3).join(", ")].filter(Boolean).join(" · ")}</Text>
            </Pressable>
          ))}
          {replace.isError ? <Notice tone="danger">{visitError(replace.error, "The request could not be saved. Please try again.")}</Notice> : null}
          {replace.isSuccess ? <Notice tone="success">Replacement request saved.</Notice> : null}
          <View style={styles.gap}>
            <ActionButton label="Request this replacement" icon="account-switch-outline" busy={replace.isPending} disabled={!picked} onPress={() => replace.mutate(picked)} />
          </View>
        </DataState>
      )}

      <SectionLabel>Finish the handover</SectionLabel>
      {!openShift ? (
        <Text style={styles.sub}>Confirming a handover becomes possible after you choose a replacement worker.</Text>
      ) : confirm ? (
        <View style={styles.gap}>
          <Notice tone="warn" title={confirm === "family" ? "Confirm family is at the bedside?" : "Finish the handover?"}>
            {confirm === "family"
              ? "Confirm only if a family member is with the patient right now. The current worker will leave and start a mandatory break."
              : "The replacement worker has completed the bedside overlap. The current worker will leave and start a mandatory break."}
          </Notice>
          <ActionButton
            label={confirm === "family" ? "Yes, family is at the bedside" : "Yes, finish handover"}
            busy={handover.isPending}
            onPress={() => handover.mutate({ family: confirm === "family", notes: notes.trim() }, { onSuccess: () => { setConfirm(null); setDone(confirm === "family" ? "Family arrival confirmed and the shift was handed over." : "Handover completed."); } })}
          />
          <ActionButton label="Go back" tone="outline" disabled={handover.isPending} onPress={() => setConfirm(null)} />
        </View>
      ) : (
        <View style={styles.gap}>
          <Field label="Handover note (optional)" value={notes} onChangeText={setNotes} maxLength={1000} multiline placeholder="Anything the next worker should know" />
          <ActionButton label="Family arrived at bedside" icon="account-heart-outline" tone="outline" onPress={() => setConfirm("family")} />
          {overlapReady ? <ActionButton label="Finish handover" icon="check" onPress={() => setConfirm("finish")} /> : null}
        </View>
      )}
      {handover.isError ? <Notice tone="danger">{visitError(handover.error, "The handover could not be completed. Please try again.")}</Notice> : null}
      {done ? <Notice tone="success">{done}</Notice> : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginBottom: 10 },
  head: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 },
  title: { fontSize: 17, fontWeight: "800", color: colors.text },
  sub: { fontSize: 14, color: colors.textMuted, lineHeight: 20, marginTop: 2 },
  worker: { minHeight: 64, padding: 14, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.surface, marginBottom: 10 },
  workerOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  gap: { gap: 10, marginTop: 6 }
});
