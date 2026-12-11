import { openZoom } from "@/features/care/services/zoomLink";
import React, { useState } from "react";
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { doctorService, isValidTime, type Appointment, type DoctorSchedule } from "@/features/doctor/services/doctorService";
import { useLoad } from "@/features/doctor/components/useLoad";
import { StateMessage, adminStyles } from "@/features/admin/components/AdminUi";
import { toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

const DURATIONS = [15, 30, 45, 60];

function statusColors(s: string) {
  if (s === "Accepted") return { bg: colors.primaryLight, fg: colors.primary };
  if (s === "Completed") return { bg: colors.tealLight, fg: colors.teal };
  if (s === "Cancelled" || s === "Rejected") return { bg: colors.dangerLight, fg: colors.danger };
  return { bg: colors.warningLight, fg: colors.warning };
}

function Appointments() {
  const { data, setData, error, loading, refreshing, refresh, retry } = useLoad(doctorService.appointments);
  const [busyId, setBusyId] = useState<string | null>(null);

  if (loading) return <ActivityIndicator style={{ marginTop: 30 }} color={colors.primary} />;
  if (error || !data) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load appointments" body={error ?? undefined} actionLabel="Try again" onAction={retry} />;

  const update = async (a: Appointment, status: "Accepted" | "Completed" | "Cancelled") => {
    if (busyId) return;
    setBusyId(a.id);
    try {
      await doctorService.setAppointmentStatus(a.id, status);
      setData(data.map((x) => (x.id === a.id ? { ...x, status } : x)));
      refresh();
    } catch (e) {
      Alert.alert("Couldn't update appointment", toApiError(e).message);
    } finally {
      setBusyId(null);
    }
  };

  const startZoom = async (a: Appointment) => {
    if (busyId) return;
    setBusyId(a.id);
    try {
      await openZoom(await doctorService.zoomHostLink(a.id));
    } catch (error) {
      Alert.alert("Couldn’t start Zoom", toApiError(error).message);
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = (a: Appointment) =>
    Alert.alert("Reject this appointment?", `${a.patientName} will be notified.`, [
      { text: "Keep", style: "cancel" },
      { text: "Reject", style: "destructive", onPress: () => void update(a, "Cancelled") }
    ]);

  return (
    <ScrollView contentContainerStyle={adminStyles.scroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      {data.length === 0 ? <StateMessage icon="calendar-blank-outline" title="No appointments found" /> : data.map((a) => {
        const c = statusColors(a.status);
        const d = new Date(a.date);
        const busy = busyId === a.id;
        return (
          <View key={a.id} style={adminStyles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.name}>{a.patientName}</Text>
              <Text style={[styles.pill, { backgroundColor: c.bg, color: c.fg }]}>{a.status.toUpperCase()}</Text>
            </View>
            <Text style={styles.muted}>{Number.isNaN(d.getTime()) ? a.date : d.toLocaleDateString()}  ·  {a.timeSlot}{a.durationMinutes ? ` · ${a.durationMinutes} min` : ""}</Text>
            {a.status === "Scheduled" ? (
              <View style={styles.actions}>
                <Pressable disabled={busy} onPress={() => update(a, "Accepted")} style={[styles.btn, { backgroundColor: colors.teal }, busy && styles.dim]}>
                  {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Accept</Text>}
                </Pressable>
                <Pressable disabled={busy} onPress={() => confirmReject(a)} style={[styles.btn, { backgroundColor: colors.danger }, busy && styles.dim]}>
                  <Text style={styles.btnText}>Reject</Text>
                </Pressable>
              </View>
            ) : null}
            {a.status === "Accepted" && a.online && (
              <Pressable accessibilityRole="button" disabled={busyId !== null} onPress={() => void (a.videoReady ? startZoom(a) : update(a, "Accepted"))} style={[styles.btn, { backgroundColor: colors.teal, marginTop: 12 }]}>
                <Text style={styles.btnText}>{a.videoReady ? "Start Zoom" : "Prepare Zoom link"}</Text>
              </Pressable>
            )}
            {a.status === "Accepted" ? (
              <Pressable disabled={busy} onPress={() => update(a, "Completed")} style={[styles.btn, { backgroundColor: colors.primary, marginTop: 12 }, busy && styles.dim]}>
                {busy ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Complete Appointment</Text>}
              </Pressable>
            ) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

function Availability() {
  const { data, setData, error, loading, retry } = useLoad(doctorService.schedule);
  const [saving, setSaving] = useState(false);

  if (loading) return <ActivityIndicator style={{ marginTop: 30 }} color={colors.primary} />;
  if (error || !data) return <StateMessage icon="alert-circle-outline" tone="error" title="Couldn't load your schedule" body={error ?? undefined} actionLabel="Try again" onAction={retry} />;

  const patch = (next: DoctorSchedule) => setData(next);
  const setDay = (i: number, p: Partial<DoctorSchedule["availability"][number]>) =>
    patch({ ...data, availability: data.availability.map((d, k) => (k === i ? { ...d, ...p } : d)) });

  const save = async () => {
    if (saving) return;
    for (const d of data.availability) {
      if (!d.isAvailable) continue;
      if (!isValidTime(d.startTime) || !isValidTime(d.endTime)) return Alert.alert("Check the times", `${d.day}: use 24-hour HH:MM, for example 09:00.`);
      if (d.startTime >= d.endTime) return Alert.alert("Check the times", `${d.day}: the end time must be after the start time.`);
    }
    setSaving(true);
    try {
      await doctorService.saveSchedule(data);
      Alert.alert("Saved", "Your availability was updated.");
    } catch (e) {
      Alert.alert("Couldn't save", toApiError(e).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={adminStyles.scroll} keyboardShouldPersistTaps="handled">
      <View style={adminStyles.card}>
        <Text style={styles.name}>Appointment slot length</Text>
        <View style={styles.chips}>
          {DURATIONS.map((m) => (
            <Pressable key={m} onPress={() => patch({ ...data, slotDuration: m })} style={[styles.chip, data.slotDuration === m && styles.chipOn]}>
              <Text style={[styles.chipText, data.slotDuration === m && { color: colors.primary }]}>{m} min</Text>
            </Pressable>
          ))}
        </View>
      </View>
      {data.availability.map((d, i) => (
        <View key={d.day} style={[adminStyles.card, !d.isAvailable && { opacity: 0.75 }]}>
          <View style={styles.rowBetween}>
            <Text style={styles.name}>{d.day}</Text>
            <Switch value={d.isAvailable} onValueChange={(v) => setDay(i, { isAvailable: v })} trackColor={{ true: colors.teal, false: colors.trackOff }} />
          </View>
          {d.isAvailable ? (
            <View style={styles.times}>
              <TextInput value={d.startTime} onChangeText={(t) => setDay(i, { startTime: t.trim() })} style={styles.time} maxLength={5} placeholder="09:00" placeholderTextColor={colors.placeholder} keyboardType="numbers-and-punctuation" accessibilityLabel={`${d.day} start time`} />
              <Text style={styles.muted}>to</Text>
              <TextInput value={d.endTime} onChangeText={(t) => setDay(i, { endTime: t.trim() })} style={styles.time} maxLength={5} placeholder="17:00" placeholderTextColor={colors.placeholder} keyboardType="numbers-and-punctuation" accessibilityLabel={`${d.day} end time`} />
            </View>
          ) : <Text style={styles.muted}>Unavailable</Text>}
        </View>
      ))}
      <Pressable onPress={save} disabled={saving} style={[styles.btn, { backgroundColor: colors.primary, height: 52 }, saving && styles.dim]}>
        {saving ? <ActivityIndicator color={colors.white} /> : <Text style={styles.btnText}>Save Availability</Text>}
      </Pressable>
    </ScrollView>
  );
}

export function DoctorSchedulePanel() {
  const [tab, setTab] = useState<"appointments" | "availability">("appointments");
  return (
    <View style={{ flex: 1 }}>
      <View style={styles.seg}>
        {(["appointments", "availability"] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} accessibilityRole="tab" accessibilityState={{ selected: tab === t }} style={[styles.segItem, tab === t && styles.segOn]}>
            <Text style={[styles.segText, tab === t && { color: colors.white }]}>{t === "appointments" ? "Appointments" : "Availability"}</Text>
          </Pressable>
        ))}
      </View>
      {tab === "appointments" ? <Appointments /> : <Availability />}
    </View>
  );
}

const styles = StyleSheet.create({
  seg: { flexDirection: "row", marginHorizontal: 16, marginTop: 4, backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 4 },
  segItem: { flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: 9 },
  segOn: { backgroundColor: colors.primary },
  segText: { fontWeight: "800", fontSize: 14, color: colors.slate },
  rowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  name: { fontSize: 16, fontWeight: "800", color: colors.text, flexShrink: 1 },
  muted: { fontSize: 14, color: colors.textMuted, marginTop: 4 },
  pill: { fontSize: 10.5, fontWeight: "800", letterSpacing: 0.6, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: "hidden" },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  btn: { flex: 1, height: 46, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  btnText: { color: colors.white, fontWeight: "800", fontSize: 15 },
  dim: { opacity: 0.55 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 },
  chip: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.inputBg },
  chipOn: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  chipText: { fontWeight: "800", color: colors.slate },
  times: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 10 },
  time: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.inputBg, textAlign: "center", fontSize: 16, fontWeight: "700", color: colors.text }
});
