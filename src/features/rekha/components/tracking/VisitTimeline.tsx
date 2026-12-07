import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { colors } from "@/theme/colors";
import { ui } from "@/theme/ui";
import { ENDED_VISIT, type RkTimelineStep } from "@/features/rekha/services/rekhaBookingsService";
import { formatClock } from "@/features/rekha/services/rekhaService";

/** Labels for every VisitStep.step value the backend can record (models/VisitStep.js). */
const LABEL: Record<string, string> = {
  assigned: "Worker assigned",
  meeting_code_failed: "Worker entered a code that did not match",
  on_the_way: "Worker on the way",
  met_patient: "Worker met the patient",
  checked_in: "Meeting code verified",
  at_hospital: "Reached the hospital",
  in_queue: "In the queue",
  in_progress: "Visit in progress",
  test_done: "Tests done",
  leaving: "Leaving the hospital",
  service_ended: "Visit ended",
  completed: "Visit completed",
  closed: "Bill settled and closed",
  shift_handover_started: "Worker handover started",
  shift_handed_over: "Worker handover completed",
  emergency_triggered: "Emergency alert raised",
  worker_cancelled_accepted: "Worker cancelled, Oeja is finding another"
};
const ALERT_STEPS = ["meeting_code_failed", "emergency_triggered", "worker_cancelled_accepted"];

/** The normal order of a visit; the stages after the latest recorded one are listed as "not reached yet" (no time, no estimate). */
const PATH = ["assigned", "on_the_way", "met_patient", "at_hospital", "in_queue", "test_done", "leaving", "service_ended"];
const PATH_INDEX: Record<string, number> = { assigned: 0, on_the_way: 1, met_patient: 2, checked_in: 2, at_hospital: 3, in_queue: 4, in_progress: 4, test_done: 5, leaving: 6, service_ended: 7, completed: 7, closed: 7 };

interface Row { id: string; title: string; sub: string; state: "done" | "current" | "todo" | "alert" }

export function buildRows(steps: RkTimelineStep[], visitStatus: string): Row[] {
  const sorted = [...steps].filter((s) => LABEL[s.key]).sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  const ended = ENDED_VISIT.includes(visitStatus);
  // The newest step on the normal path is the current stage (unless the visit has ended).
  let currentId = "";
  for (const s of sorted) if (s.key in PATH_INDEX) currentId = s.id;
  const rows: Row[] = sorted.map((s) => ({
    id: s.id,
    title: LABEL[s.key],
    sub: [formatClock(s.at), s.key === "meeting_code_failed" || s.key === "emergency_triggered" ? "" : s.note].filter(Boolean).join(" · "),
    state: ALERT_STEPS.includes(s.key) ? "alert" : s.id === currentId && !ended ? "current" : "done"
  }));
  const reached = sorted.reduce((max, s) => (s.key in PATH_INDEX ? Math.max(max, PATH_INDEX[s.key]) : max), -1);
  if (!ended) PATH.forEach((key, i) => { if (i > reached) rows.push({ id: `todo-${key}`, title: LABEL[key], sub: "Not reached yet", state: "todo" }); });
  return rows;
}

/** Visit progress from recorded events only. Times are the backend's occurredAt values. */
export function VisitTimeline({ steps, visitStatus }: { steps: RkTimelineStep[]; visitStatus: string }) {
  const rows = buildRows(steps, visitStatus);
  return (
    <View>
      {rows.map((row, i) => {
        const last = i === rows.length - 1;
        const done = row.state === "done";
        return (
          <View key={row.id} style={styles.row}>
            <View style={styles.rail}>
              <View style={[styles.dot, row.state === "done" && { backgroundColor: ui.green }, row.state === "current" && { backgroundColor: ui.primary }, row.state === "alert" && { backgroundColor: colors.warning }, row.state === "todo" && styles.todoDot]}>
                {done && <MaterialCommunityIcons name="check" size={16} color={colors.white} />}
                {row.state === "current" && <MaterialCommunityIcons name="clock-outline" size={16} color={colors.white} />}
                {row.state === "alert" && <MaterialCommunityIcons name="alert-outline" size={16} color={colors.white} />}
              </View>
              {!last && <View style={[styles.line, row.state === "todo" && { backgroundColor: ui.grey }]} />}
            </View>
            <View style={styles.copy}>
              <Text style={[styles.title, row.state === "todo" && { color: ui.muted }]}>{row.title}</Text>
              {row.sub ? <Text style={styles.sub}>{row.sub}</Text> : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 14 },
  rail: { width: 30, alignItems: "center" },
  dot: { width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  todoDot: { backgroundColor: ui.card, borderWidth: 2, borderColor: ui.dash },
  line: { width: 2, flex: 1, minHeight: 16, backgroundColor: ui.green },
  copy: { flex: 1, paddingBottom: 16 },
  title: { fontSize: 15.5, fontWeight: "700", color: ui.text },
  sub: { fontSize: 13, color: ui.muted, marginTop: 2 }
});
