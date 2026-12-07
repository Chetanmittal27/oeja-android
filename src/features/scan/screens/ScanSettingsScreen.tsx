import { scanAlert, confirmScanAction } from "../services/scanFeedback";
import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoute, type RouteProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { Chip } from "@/components/kit/Parts";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { api } from "@/services/api/apiClient";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

type Consent = { _id: string; purpose: string; granted: boolean; textVersion: string; language?: string; consentedAt?: string; withdrawnAt?: string; case?: { _id: string; caseNo: string } };
type Complaint = { _id: string; subject: string; status: string; ticketNo: string };
const categories = [
  ["report_quality", "Report quality"], ["turnaround_delay", "Turnaround delay"], ["billing_refund", "Billing or refund"],
  ["privacy_consent", "Privacy or consent"], ["data_leak_suspected", "Suspected data leak"], ["major_discrepancy_followup", "Major discrepancy"], ["other", "Other"],
] as const;

export function ScanSettingsScreen() {
  const { uid, enabled } = usePatientScope();
  const qc = useQueryClient();
  const key = ["patient", uid, "scan", "consents"] as const;
  const history = useQuery({ queryKey: key, queryFn: () => api.get<{ consents: Consent[]; withdrawals: { _id: string; withdrawnAt: string }[] }>("/scan/consents/my"), enabled });
  const withdraw = useMutation({
    mutationFn: (caseId: string) => api.post("/scan/consents/research/withdraw", { caseId }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient", uid, "scan"] }),
    onError: (error) => scanAlert("Could not withdraw consent", getErrorMessage(error)),
  });
  return (
    <Screen>
      <PageHeader title="Scan Consent Settings" />
      <DataState loading={history.isLoading} error={history.isError} empty={!history.data?.consents.length && !history.data?.withdrawals.length} emptyMessage="No consent history." onRetry={() => history.refetch()}>
        {history.data?.consents.map((consent) => (
          <Card key={consent._id} style={styles.card}>
            <Text style={styles.title}>{[consent.purpose.replace(/_/g, " "), consent.case?.caseNo].filter(Boolean).join(" · ")}</Text>
            <Text style={styles.text}>{consent.withdrawnAt ? "Withdrawn" : consent.granted ? "Granted" : "Denied"} · {consent.textVersion}{consent.language ? ` · ${consent.language === "hi" ? "Hindi" : "English"}` : ""}</Text>
            {consent.consentedAt ? <Text style={styles.text}>{new Date(consent.consentedAt).toLocaleDateString("en-IN")}</Text> : null}
            {consent.purpose === "research" && consent.granted && !consent.withdrawnAt && consent.case && (
              <PrimaryButton label="Withdraw research consent" variant="outline" onPress={withdraw.isPending ? undefined : () => {
                const caseId = consent.case!._id;
                confirmScanAction("Withdraw research consent?", "This removes the case from future research exports.",
                  "Withdraw", () => withdraw.mutate(caseId), true);
              }} />
            )}
          </Card>
        ))}
        {history.data?.withdrawals.length ? <SectionLabel>Research withdrawals</SectionLabel> : null}
        {history.data?.withdrawals.map((item) => <Text key={item._id} style={styles.text}>{new Date(item.withdrawnAt).toLocaleString("en-IN")}</Text>)}
      </DataState>
    </Screen>
  );
}

export function ScanComplaintScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "ScanComplaint">>();
  const { uid, enabled } = usePatientScope();
  const qc = useQueryClient();
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number][0]>("other");
  const [ticket, setTicket] = useState("");
  const key = ["patient", uid, "scan", "complaints"] as const;
  const history = useQuery({ queryKey: key, queryFn: () => api.get<{ complaints: Complaint[] }>("/scan/complaints"), enabled });
  const send = useMutation({
    mutationFn: () => api.post<{ complaint: Complaint }>("/scan/complaints", { caseId: params?.caseId, category, subject: subject.trim(), description: description.trim() }),
    onSuccess: (data) => {
      setTicket(data.complaint.ticketNo);
      setSubject("");
      setDescription("");
      return qc.invalidateQueries({ queryKey: key });
    },
  });
  return (
    <Screen>
      <PageHeader title="Scan concerns" />
      <Card style={styles.card}>
        <View style={styles.chips}>{categories.map(([value, label]) => <Chip key={value} label={label} selected={category === value} onPress={() => setCategory(value)} />)}</View>
        <TextInput value={subject} onChangeText={setSubject} accessibilityLabel="Subject" placeholder="Subject" placeholderTextColor={colors.placeholder} style={styles.input} />
        <TextInput value={description} onChangeText={setDescription} multiline accessibilityLabel="Description" placeholder="Description" placeholderTextColor={colors.placeholder} style={styles.input} />
        <PrimaryButton label={send.isPending ? "Submitting…" : "Submit concern"} onPress={!enabled || send.isPending || !subject.trim() || !description.trim() ? undefined : () => send.mutate()} />
        {ticket ? <Text style={styles.title} accessibilityRole="alert">Ticket {ticket}</Text> : null}
        {send.isError && <Text style={styles.error} accessibilityRole="alert">{getErrorMessage(send.error)}</Text>}
      </Card>
      <SectionLabel>Your tickets</SectionLabel>
      <DataState loading={history.isLoading} error={history.isError} empty={!history.data?.complaints.length} emptyMessage="No tickets yet." onRetry={() => history.refetch()}>
        {history.data?.complaints.map((item) => <Card key={item._id} style={styles.card}><Text style={styles.title}>{item.subject}</Text><Text style={styles.text}>{item.ticketNo} · {item.status.replace(/_/g, " ")}</Text></Card>)}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, marginBottom: 10, gap: 8 },
  title: { color: colors.text, fontSize: 16, fontWeight: "800" },
  text: { color: colors.textMuted, fontSize: 14 },
  error: { color: colors.danger },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: { backgroundColor: colors.inputBg, color: colors.text, borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 10 },
});
