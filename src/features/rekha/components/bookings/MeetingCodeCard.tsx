import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card } from "@/components/ui";
import { useMeetingCode } from "@/features/rekha/hooks/rekhaBookingsHooks";
import { useForegroundScreen } from "@/services/api/useAccountChanges";
import { ui } from "@/theme/ui";

/** Visit states before the worker has entered the code. Once the visit has moved on the code is no longer fetched or shown. */
const BEFORE_VERIFY = ["assigned", "on_the_way"];

/**
 * Shows the 4-digit meeting code the patient reads out to the worker. It comes only from the backend
 * (GET /rekha/bookings/:id/meeting-code), is hidden until the patient taps Show, hides again when the app goes to the
 * background, is never logged or stored, and is fetched only for a confirmed booking with an assigned worker.
 */
export function MeetingCodeCard({ bookingId, status, visitStatus, hasWorker }: { bookingId: string; status: string; visitStatus: string; hasWorker: boolean }) {
  const waiting = status === "confirmed" && hasWorker && BEFORE_VERIFY.includes(visitStatus);
  const query = useMeetingCode(bookingId, visitStatus, waiting);
  const foreground = useForegroundScreen();
  const [shown, setShown] = useState(false);
  useEffect(() => { if (!foreground) setShown(false); }, [foreground]);
  useEffect(() => { setShown(false); }, [visitStatus]);

  if (status !== "confirmed" || !hasWorker) return null;

  if (!waiting) {
    const started = ["met_patient", "checked_in", "at_hospital", "in_queue", "in_progress", "test_done", "leaving", "service_ended", "completed", "closed"].includes(visitStatus);
    if (!started) return null;
    return (
      <Card style={styles.card}>
        <View style={styles.head}>
          <MaterialCommunityIcons name="shield-check-outline" size={22} color={ui.green} />
          <Text style={styles.title}>Meeting code</Text>
        </View>
        <Text style={styles.note}>Your worker has started the visit, so the code is no longer needed.</Text>
      </Card>
    );
  }

  const code = query.data;
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <MaterialCommunityIcons name="shield-key-outline" size={22} color={ui.amber} />
        <Text style={styles.title}>Meeting code</Text>
      </View>
      <Text style={styles.note}>Tell this code to your worker only when you meet in person. Do not share it by message or phone.</Text>
      {query.isLoading ? (
        <Text style={styles.note}>Loading your code…</Text>
      ) : query.isError ? (
        <Pressable onPress={() => query.refetch()} accessibilityRole="button" style={styles.retry}>
          <Text style={styles.retryText}>We could not load the code. Tap to try again.</Text>
        </Pressable>
      ) : !code ? (
        <Text style={styles.note}>Your code is not available yet. It appears once Oeja confirms your worker.</Text>
      ) : (
        <>
          <Text style={styles.code} accessibilityLabel={shown ? `Meeting code ${code.split("").join(" ")}` : "Meeting code hidden"}>
            {shown ? code.split("").join(" ") : "• • • •"}
          </Text>
          <View style={styles.row}>
            <Pressable onPress={() => setShown((v) => !v)} accessibilityRole="button" style={styles.toggle}>
              <MaterialCommunityIcons name={shown ? "eye-off-outline" : "eye-outline"} size={20} color={ui.primary} />
              <Text style={styles.toggleText}>{shown ? "Hide code" : "Show code"}</Text>
            </Pressable>
            <Pressable onPress={() => query.refetch()} accessibilityRole="button" style={styles.toggle} hitSlop={8}>
              <MaterialCommunityIcons name="refresh" size={20} color={ui.primary} />
              <Text style={styles.toggleText}>Refresh</Text>
            </Pressable>
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, backgroundColor: ui.amberBg },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 16, fontWeight: "800", color: ui.text },
  note: { fontSize: 14, color: ui.textSoft, lineHeight: 20 },
  code: { fontSize: 38, fontWeight: "800", color: ui.amber, letterSpacing: 4, textAlign: "center", paddingVertical: 6 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  toggle: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44, paddingHorizontal: 4 },
  toggleText: { fontSize: 15, fontWeight: "700", color: ui.primary },
  retry: { minHeight: 44, justifyContent: "center" },
  retryText: { fontSize: 14.5, color: ui.red, fontWeight: "700" }
});
