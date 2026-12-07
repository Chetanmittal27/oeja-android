import React from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Card } from "@/components/ui";
import { minutesAgo, type RkGps } from "@/features/rekha/services/rekhaBookingsService";
import { ui } from "@/theme/ui";

/** A location older than this is shown as possibly out of date. */
const STALE_AFTER_MS = 5 * 60_000;

/**
 * Worker location exactly as the backend holds it (tripTimer.lastKnownGps, pushed by the worker's phone).
 * There is no route, ETA or map here: the backend provides none, so none is invented.
 */
export function WorkerLocationCard({ gps, now, checkedAt, refreshing, onRefresh }: { gps: RkGps | null; now: number; checkedAt: number; refreshing: boolean; onRefresh: () => void }) {
  const age = gps?.updatedAt != null ? now - gps.updatedAt : null;
  const stale = age !== null && age > STALE_AFTER_MS;
  const state = !gps ? "missing" : age === null ? "unknown" : stale ? "stale" : "fresh";
  const color = state === "fresh" ? ui.green : state === "missing" ? ui.muted : ui.amber;
  const headline = {
    missing: "Your worker has not shared a location yet",
    unknown: "Worker location received, update time unknown",
    stale: "Worker location may be out of date",
    fresh: "Worker location is up to date"
  }[state];
  const open = () => {
    if (!gps) return;
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${gps.lat},${gps.lng}`).catch(() => undefined);
  };
  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <MaterialCommunityIcons name={state === "missing" ? "map-marker-off-outline" : "map-marker-radius-outline"} size={24} color={color} />
        <View style={styles.copy}>
          <Text style={styles.title}>{headline}</Text>
          {gps?.updatedAt != null && <Text style={styles.sub}>Last updated {minutesAgo(gps.updatedAt, now)}</Text>}
        </View>
      </View>
      {state === "missing" && <Text style={styles.note}>Location appears here once your worker's phone shares it. Oeja does not guess where your worker is.</Text>}
      {state === "stale" && <Text style={styles.note}>Your worker's phone has not updated for a while, so the spot below may no longer be correct.</Text>}
      {gps && (
        <Pressable onPress={open} accessibilityRole="button" style={styles.link}>
          <MaterialCommunityIcons name="open-in-new" size={20} color={ui.primary} />
          <Text style={styles.linkText}>Open last known spot in Maps</Text>
        </Pressable>
      )}
      <View style={styles.foot}>
        <Text style={styles.checked}>Checked {minutesAgo(checkedAt, now)}</Text>
        <Pressable onPress={onRefresh} disabled={refreshing} accessibilityRole="button" hitSlop={8} style={styles.refresh}>
          <MaterialCommunityIcons name="refresh" size={20} color={ui.primary} />
          <Text style={styles.linkText}>{refreshing ? "Refreshing…" : "Refresh"}</Text>
        </Pressable>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10 },
  head: { flexDirection: "row", gap: 12, alignItems: "center" },
  copy: { flex: 1 },
  title: { fontSize: 16, fontWeight: "800", color: ui.text },
  sub: { fontSize: 13.5, color: ui.muted, marginTop: 2 },
  note: { fontSize: 14, color: ui.textSoft, lineHeight: 20 },
  link: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 44 },
  linkText: { fontSize: 15, fontWeight: "700", color: ui.primary },
  foot: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  checked: { fontSize: 12.5, color: ui.muted },
  refresh: { flexDirection: "row", alignItems: "center", gap: 6, minHeight: 44 }
});
