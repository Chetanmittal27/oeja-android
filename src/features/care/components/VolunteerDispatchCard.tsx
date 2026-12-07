import { useEffect, useRef, useState } from "react";
import { Alert, StyleSheet, Text, TextInput } from "react-native";
import * as Location from "expo-location";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, DataState, PrimaryButton } from "@/components/ui";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { secureStorage } from "@/security/secureStorage";
import { api } from "@/services/api/apiClient";
import { ApiError, getErrorMessage, toApiError } from "@/services/api/apiError";
import { useAccountChanges, useForegroundScreen } from "@/services/api/useAccountChanges";
import { colors } from "@/theme/colors";

interface EmergencyStatus {
  emergencyId: string;
  status: string;
  currentTier?: number;
  notifiedCount?: number;
  estimatedNotifiedCount?: number;
  timeline?: { event: string; metadata?: { reason?: string } }[];
  acceptedVolunteer?: { firstName?: string; lastName?: string } | null;
}

const statusText: Record<string, string> = {
  Created: "Searching for nearby volunteers",
  Matched: "Searching for nearby volunteers",
  Notified: "Volunteers notified",
  Escalated: "Search expanded",
  Accepted: "Volunteer accepted",
  Closed: "Emergency closed",
};

export function VolunteerDispatchCard() {
  const { enabled, uid } = usePatientScope();
  const focused = useForegroundScreen();
  const qc = useQueryClient();
  const storageKey = `patient.emergency.${uid}`;
  const savedKey = ["patient", uid, "active-emergency"] as const;
  const [address, setAddress] = useState("");
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const requestKey = useRef<string | null>(null);
  const saved = useQuery({ queryKey: savedKey, queryFn: () => secureStorage.get(storageKey), enabled, staleTime: Infinity });
  const id = saved.data;
  const statusKey = ["patient", uid, "emergency", id] as const;
  const status = useQuery({
    queryKey: statusKey,
    queryFn: ({ signal }) => api.get<EmergencyStatus>(`/emergencies/${encodeURIComponent(id!)}/status`, { signal }),
    enabled: enabled && focused && !!id,
    refetchInterval: (query) => focused && query.state.data?.status !== "Closed" ? 8000 : false,
    retry: false,
  });
  useEffect(() => {
    if (!id || !status.isError || toApiError(status.error).status !== 404) return;
    qc.setQueryData(savedKey, null);
    void secureStorage.remove(storageKey).catch(() => undefined);
    setError("The previous emergency request could not be found.");
  }, [id, status.isError, status.error, qc, uid, storageKey]);
  useAccountChanges({
    active: enabled && focused && !!id && status.data?.status !== "Closed",
    userId: uid,
    event: "emergency.status",
    refresh: () => { void status.refetch(); },
    updatedAt: status.dataUpdatedAt,
  });

  const dispatch = useMutation({
    mutationFn: async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) throw new ApiError("validation", "Allow location access to request nearby volunteer help.");
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      if (coords.latitude === 0 && coords.longitude === 0) throw new ApiError("validation", "A location could not be confirmed. Try again.");
      requestKey.current ??= `patient-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const manualAddress = address.trim();
      return api.post<EmergencyStatus>("/emergencies", {
        location: { latitude: coords.latitude, longitude: coords.longitude },
        resolvedAddress: manualAddress.length >= 3 ? manualAddress : `GPS: ${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
        manualAddress,
        medicalSummary: summary.trim(),
        idempotencyKey: requestKey.current,
      });
    },
    onSuccess: (response) => {
      requestKey.current = null;
      qc.setQueryData(["patient", uid, "emergency", response.emergencyId], response);
      qc.setQueryData(savedKey, response.emergencyId);
      void secureStorage.set(storageKey, response.emergencyId).catch(() => {
        setError("Your request was sent, but this device could not save it for reopening after the app closes.");
      });
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const stop = useMutation({
    mutationFn: () => api.put<EmergencyStatus>(`/emergencies/${encodeURIComponent(id!)}/stop`),
    onSuccess: async (response) => {
      await qc.cancelQueries({ queryKey: statusKey });
      qc.setQueryData<EmergencyStatus>(statusKey, (previous) => ({ ...previous, ...response }));
    },
    onError: (err) => setError(getErrorMessage(err)),
  });

  const current = status.data;
  const active = !!id && current?.status !== "Closed";
  const count = current?.notifiedCount ?? current?.estimatedNotifiedCount;
  const noVolunteers = current?.status === "Escalated" && current.timeline?.some((entry) => entry.event === "emergency.closed" && entry.metadata?.reason === "No available volunteers");
  const volunteer = [current?.acceptedVolunteer?.firstName, current?.acceptedVolunteer?.lastName].filter(Boolean).join(" ");

  return (
    <Card style={styles.card}>
      <Text style={styles.title}>Emergency Help Now</Text>
      <DataState loading={saved.isLoading} error={saved.isError} onRetry={() => saved.refetch()}>
        {current && <Text accessibilityLiveRegion="polite" style={styles.title}>{noVolunteers ? "No available volunteers were found" : statusText[current.status] ?? current.status}</Text>}
        {current?.currentTier ? <Text style={styles.text}>Search radius {current.currentTier} km</Text> : null}
        {count !== undefined && <Text style={styles.text}>Volunteers notified {count}</Text>}
        {current?.status === "Accepted" && volunteer ? <Text style={styles.text}>Assigned volunteer {volunteer}</Text> : null}
        {active ? (
          <>
            <DataState loading={status.isLoading} error={status.isError} onRetry={() => status.refetch()} />
            <PrimaryButton label={stop.isPending ? "Closing request…" : "Stop emergency"} variant="outline" onPress={stop.isPending ? undefined : () => {
              Alert.alert("Stop emergency?", "This closes your volunteer request.", [
                { text: "Keep open", style: "cancel" },
                { text: "Stop emergency", style: "destructive", onPress: () => { setError(""); stop.mutate(); } },
              ]);
            }} />
          </>
        ) : (
          <>
            <Text style={styles.text}>Volunteer dispatch uses your current location. For emergency services, call 112.</Text>
            <TextInput value={address} onChangeText={setAddress} maxLength={240} placeholder="Address (optional)" accessibilityLabel="Address" placeholderTextColor={colors.placeholder} style={styles.input} />
            <TextInput value={summary} onChangeText={setSummary} maxLength={600} multiline placeholder="Medical summary (optional)" accessibilityLabel="Medical summary" placeholderTextColor={colors.placeholder} style={styles.input} />
            <PrimaryButton label={dispatch.isPending ? "Requesting help…" : "Request volunteer help"} icon="map-marker-outline" onPress={dispatch.isPending || !enabled ? undefined : () => { setError(""); dispatch.mutate(); }} />
          </>
        )}
      </DataState>
      {error ? <Text style={styles.error} accessibilityRole="alert">{error}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, marginTop: 16, gap: 10 },
  title: { color: colors.text, fontSize: 17, fontWeight: "800" },
  text: { color: colors.textMuted, fontSize: 14 },
  input: { backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderRadius: 12, color: colors.text, padding: 10 },
  error: { color: colors.danger, fontSize: 14 },
});
