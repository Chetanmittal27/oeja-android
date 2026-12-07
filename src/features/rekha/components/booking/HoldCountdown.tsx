import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { ui } from "@/theme/ui";

/** Milliseconds left until `expiresAt` (the time the backend gave), ticking once a second. Null when there is no hold. */
export function useRemaining(expiresAt: number | null): number | null {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (expiresAt === null) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);
  return expiresAt === null ? null : Math.max(0, expiresAt - now);
}

export const clock = (ms: number) => {
  const total = Math.ceil(ms / 1000);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

/** Large countdown for the booking hold. Turns red in the last minute. */
export function HoldCountdown({ remainingMs }: { remainingMs: number }) {
  const urgent = remainingMs < 60_000;
  const tone = remainingMs === 0 ? ui.red : urgent ? ui.amber : ui.primary;
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={remainingMs === 0 ? "Booking hold has ended" : `${clock(remainingMs)} left to complete payment`}
      style={[s.box, { backgroundColor: remainingMs === 0 ? ui.redBg : urgent ? ui.amberBg : ui.primaryTint }]}
    >
      <MaterialCommunityIcons name="timer-sand" size={30} color={tone} />
      <View style={s.copy}>
        <Text style={s.label}>{remainingMs === 0 ? "Booking hold has ended" : "Time left to pay"}</Text>
        <Text style={s.hint}>{remainingMs === 0 ? "Please book again." : "Your booking is held until the timer ends."}</Text>
      </View>
      {remainingMs > 0 ? <Text style={[s.time, { color: tone }]}>{clock(remainingMs)}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 18 },
  copy: { flex: 1 },
  label: { fontSize: 17, fontWeight: "800", color: ui.text },
  hint: { fontSize: 14.5, color: ui.textSoft, marginTop: 2 },
  time: { fontSize: 32, fontWeight: "800", fontVariant: ["tabular-nums"] }
});
