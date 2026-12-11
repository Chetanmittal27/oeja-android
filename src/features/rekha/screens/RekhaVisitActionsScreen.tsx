import { useState } from "react";
import { Alert, Linking, StyleSheet, Text, TextInput, View } from "react-native";
import { useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState, PageHeader, PrimaryButton, Screen } from "@/components/ui";
import { Chip } from "@/components/kit/Parts";
import { useForegroundScreen } from "@/services/api/useAccountChanges";
import { useRekhaChat } from "../hooks/rekhaChatHooks";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useRekhaBooking, useRekhaTimeline } from "@/features/rekha/hooks/rekhaHooks";
import { rekhaService, rupees } from "@/features/rekha/services/rekhaService";
import type { RekhaServiceType } from "@/features/rekha/types/rekhaTypes";
import { api } from "@/services/api/apiClient";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

const categories = [
  ["fake_qr", "Suspicious QR"], ["off_app_deal", "Off-app payment"], ["late_arrival", "Late arrival"],
  ["misconduct", "Misconduct"], ["billing_dispute", "Billing dispute"], ["other", "Other"],
] as const;

export function RekhaVisitActionsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const foreground = useForegroundScreen();
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaVisitActions">>();
  const bookingId = params?.bookingId;
  const { uid, enabled } = usePatientScope();
  const qc = useQueryClient();
  const base = `/rekha/bookings/${encodeURIComponent(bookingId ?? "")}`;
  const booking = useRekhaBooking(bookingId);
  const timeline = useRekhaTimeline(bookingId);
  const longVisit = booking.data?.status === "confirmed" && (booking.data.expectedHours ?? 0) > 8;
  const service = booking.data?.serviceType as RekhaServiceType | undefined;
  const replacementWorkers = useQuery({
    queryKey: ["rekha", uid, "replacements", bookingId, booking.data?.helperId],
    queryFn: () => rekhaService.workers(service ?? "hospital_visit", booking.data?.helperId),
    enabled: enabled && longVisit,
  });
  const chat = useRekhaChat(bookingId, foreground && !!booking.data && booking.data.chatMode !== "waiting");
  const [category, setCategory] = useState<(typeof categories)[number][0]>("other");
  const [description, setDescription] = useState("");
  const [emergencyNote, setEmergencyNote] = useState("");
  const [called, setCalled] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [replacement, setReplacement] = useState("");
  const complaint = useMutation({
    mutationFn: () => api.post(`${base}/complaints`, { category, description: description.trim() }),
    onSuccess: () => { setDescription(""); setFeedback("Complaint submitted to Rekha operations."); },
    onError: (error) => Alert.alert("Could not submit complaint", getErrorMessage(error)),
  });
  const emergency = useMutation({
    mutationFn: () => api.post(`${base}/emergency`, { called108First: called, description: emergencyNote.trim() }),
    onSuccess: async () => {
      setEmergencyNote("");
      setFeedback("Emergency alert sent to Rekha operations.");
      await qc.invalidateQueries({ queryKey: ["rekha", uid, "timeline", bookingId] });
    },
    onError: (error) => Alert.alert("Could not send emergency alert", getErrorMessage(error)),
  });
  const handover = useMutation({
    mutationFn: (action: "replacement" | "family") => action === "replacement"
      ? api.post(`${base}/shifts/replacement`, { replacementHelperId: replacement })
      : api.post(`${base}/shifts/handover`, { familyConfirmedArrival: true }),
    onSuccess: async (_, action) => {
      setFeedback(action === "replacement" ? "Replacement request saved." : "Family arrival confirmed.");
      await qc.invalidateQueries({ queryKey: ["rekha", uid, "timeline", bookingId] });
    },
    onError: (error) => Alert.alert("Could not update handover", getErrorMessage(error)),
  });
  const bill = timeline.data?.finalBill;
  const ready = enabled && !!booking.data;

  return (
    <Screen>
      <PageHeader title="Rekha visit details" />
      {!bookingId ? <Text style={styles.text}>Open a booking from My Rekha Bookings.</Text> : (
        <DataState loading={booking.isLoading} error={booking.isError} empty={!booking.data} emptyMessage="Booking unavailable." onRetry={() => booking.refetch()}>
          {chat.data && chat.data.mode !== "waiting" && !chat.isError && (
            <PrimaryButton label={chat.data.mode === "read_only" ? "View chat history" : "Open chat"}
              onPress={() => navigation.navigate("RekhaChat", { bookingId })} />
          )}
          {bill && <Card style={styles.card}>
            <Text style={styles.title}>Final bill</Text>
            <Text style={styles.text}>Recorded visit time {bill.actualMinutes} minutes</Text>
            <Text style={styles.text}>Total {rupees(bill.totalPaise)} · Paid {rupees(bill.upfrontPaidPaise)} · Balance {rupees(bill.balanceDuePaise)}</Text>
            {bill.balanceDuePaise > 0 && <Text style={styles.text}>Online balance payment is currently unavailable.</Text>}
            <Text style={styles.text}>ABHA report transfer and Scan submission from Rekha are currently unavailable.</Text>
          </Card>}
          {booking.data?.travel && <Card style={styles.card}>
            <Text style={styles.title}>Logged travel</Text>
            <Text style={styles.text}>{[booking.data.travel.mode.replace(/_/g, " "), booking.data.travel.vehicleNumber].filter(Boolean).join(" · ")}</Text>
          </Card>}
          {booking.data?.status === "confirmed" && <Text style={styles.text}>Live trip protection information is currently unavailable.</Text>}
          {longVisit && <Card style={styles.card}>
            <Text style={styles.title}>Shift handover</Text>
            <DataState loading={replacementWorkers.isLoading} error={replacementWorkers.isError}
              empty={!replacementWorkers.data?.length} emptyMessage="No replacement workers are available." onRetry={() => replacementWorkers.refetch()}>
              <View style={styles.row}>{replacementWorkers.data?.map((item) => <Chip key={item.id} label={item.name} selected={replacement === item.id} onPress={() => setReplacement(item.id)} />)}</View>
              <PrimaryButton label="Choose replacement" variant="outline" onPress={!replacement || handover.isPending ? undefined : () => handover.mutate("replacement")} />
            </DataState>
            <PrimaryButton label="Confirm family arrived at bedside" variant="outline" onPress={handover.isPending ? undefined : () => {
              Alert.alert("Confirm bedside handover?", "Confirm only once family is with the patient.",
                [{ text: "Back", style: "cancel" }, { text: "Confirm arrival", onPress: () => handover.mutate("family") }]);
            }} />
          </Card>}
          {booking.data?.status === "confirmed" && <Card style={styles.card}>
            <Text style={styles.title}>During-visit emergency</Text>
            <PrimaryButton label="Call 108" icon="phone-outline" variant="outline" onPress={() => {
              void Linking.openURL("tel:108").catch(() => Alert.alert("Could not open the dialer"));
            }} />
            <Chip label="I called emergency services" selected={called} onPress={() => setCalled(!called)} />
            <TextInput accessibilityLabel="Emergency note" placeholder="Note for the worker and operations" placeholderTextColor={colors.placeholder} value={emergencyNote} onChangeText={setEmergencyNote} multiline style={styles.input} />
            {timeline.data?.hasActiveEmergency ? <Text style={styles.text}>An emergency alert is already active.</Text> :
              <PrimaryButton label={emergency.isPending ? "Sending alert…" : "Alert operations and worker"} onPress={!ready || emergency.isPending ? undefined : () => emergency.mutate()} />}
          </Card>}
          <Card style={styles.card}>
            <Text style={styles.title}>Raise a complaint</Text>
            <View style={styles.row}>{categories.map(([value, label]) => <Chip key={value} label={label} selected={category === value} onPress={() => setCategory(value)} />)}</View>
            <TextInput accessibilityLabel="Complaint details" placeholder="Describe what happened" placeholderTextColor={colors.placeholder} value={description} onChangeText={setDescription} multiline style={styles.input} />
            <PrimaryButton label={complaint.isPending ? "Submitting…" : "Submit complaint"} onPress={!ready || complaint.isPending || !description.trim() ? undefined : () => complaint.mutate()} />
          </Card>
          {feedback ? <Text style={styles.title} accessibilityRole="alert">{feedback}</Text> : null}
        </DataState>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, marginBottom: 10, gap: 8 }, row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  title: { color: colors.text, fontSize: 16, fontWeight: "800" }, text: { color: colors.textMuted, fontSize: 14 },
  input: { color: colors.text, backgroundColor: colors.inputBg, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 10 },
});
