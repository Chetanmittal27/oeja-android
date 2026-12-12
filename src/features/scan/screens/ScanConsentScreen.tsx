import { useRef, useState } from "react";
import { StyleSheet, Switch, Text, View } from "react-native";
import { useNavigation, usePreventRemove } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useScanBootstrap } from "@/features/scan/hooks/scanHooks";
import { scanService } from "@/features/scan/services/scanService";
import { useScanStore } from "@/features/scan/store/scanStore";
import { formatAmount } from "@/features/care/services/appointmentReceipt";
import { useUiStore } from "@/store/uiStore";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { scanAlert } from "../services/scanFeedback";
import type { ScanPolicy } from "../types/scanTypes";

function Policy({ policy, language, enabled, value, onChange, note }: {
  policy: ScanPolicy;
  language: "en" | "hi";
  enabled: boolean;
  value: boolean;
  onChange: (value: boolean) => void;
  note?: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const title = language === "hi" ? policy.titleHi : policy.title;
  const content = language === "hi" ? policy.textHi : policy.text;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.detail}>{policy.type === "second_opinion" ? "Required" : "Optional"} · {policy.version} · {language === "hi" ? "Hindi" : "English"}</Text>
        </View>
        <Switch accessibilityLabel={title} value={value} disabled={!enabled} onValueChange={onChange} />
      </View>
      {note && <Text style={styles.detail}>{note}</Text>}
      <PrimaryButton variant="outline" label={expanded ? "Hide policy" : "Read this policy"} onPress={() => setExpanded(!expanded)} />
      {expanded && <Text style={styles.detail}>{content}</Text>}
    </Card>
  );
}

const createRequestId = () => globalThis.crypto?.randomUUID?.() ??
  `scan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function ScanConsentScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<AppStackParamList>>();
  const s = useScanStore();
  const boot = useScanBootstrap();
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const language = useUiStore((state) => state.language);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const submission = s.submission;
  const config = boot.data;
  const base = config?.prices[s.scanType];
  const surcharge = s.turnaroundTier === "urgent_1h" ? config?.urgentSurcharge ?? 0 : 0;
  const canIncludeVault = !!config?.paymentAvailable && config.vaultAddOn > 0;
  const total = submission ? submission.amount : base === undefined ? null
    : base + surcharge + (s.paidVault && canIncludeVault ? config.vaultAddOn : 0);
  const hasPolicy = !!config?.policies.some((policy) => policy.type === "second_opinion" && policy.version &&
    (language === "hi" ? policy.textHi : policy.text));
  usePreventRemove(busy, () => {});

  async function proceed() {
    if (inFlight.current || !enabled) return;
    if (!hasPolicy) return scanAlert("Policy unavailable", "Reload the consent policies and try again.");
    if (!s.clinicalConsent) return scanAlert("Consent required", "Turn on the second-opinion consent to continue.");
    if (submission) {
      navigation.navigate("ScanCheckout", { caseId: submission.id });
      return;
    }
    const primaryRole = s.channel === "film_photo" ? "film_photo" : "scan_dicom";
    if (s.channel === "centre_link" ? !s.centreLink.trim() : !s.files.some((file) => file.role === primaryRole)) {
      return scanAlert("Scan required", "Go back and add scan files or a diagnostic centre link before checkout.");
    }
    const modality = config?.modalities[s.scanType];
    if (!modality || total === null) return scanAlert("Pricing unavailable", "Reload the scan details and try again.");

    inFlight.current = true;
    setBusy(true);
    setError("");
    try {
      // Reuse the same request ID when the server may already have created the quote.
      const requestId = s.requestId ?? createRequestId();
      s.set({ requestId });
      const created = await scanService.createCase(s, language, modality, requestId, s.paidVault && canIncludeVault);
      if (useScanStore.getState().requestId !== requestId) return;
      s.set({ submission: created });
      void qc.invalidateQueries({ queryKey: ["patient", uid, "scan", "cases"] });
      navigation.navigate("ScanCheckout", { caseId: created.id });
    } catch (failure) {
      setError(getErrorMessage(failure));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <Screen footer={<>
      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <PrimaryButton label={busy ? "Preparing checkout…" : "Continue to payment"} onPress={enabled && !busy ? proceed : undefined} />
    </>}>
      <PageHeader title="Review scan case" />
      <CareFlowBanner title="Case summary" subtitle={submission?.caseNo || "Review your details and consent"} icon="clipboard-text-outline" />
      <Card style={styles.card}>
        <SectionLabel>Patient and scan</SectionLabel>
        <Text style={styles.title}>{s.dependent?.patientName || config?.members.find((member) => member.accessId === s.familyAccessId)?.name || "Myself"}</Text>
        <Text style={styles.detail}>{s.scanType} · {s.turnaroundTier === "urgent_1h" ? "Urgent requested" : "Normal requested"}</Text>
        <Text style={styles.detail}>{s.reason}</Text>
        {!!s.medicalHistory && <Text style={styles.detail}>Medical history: {s.medicalHistory}</Text>}
        <Text style={styles.detail}>Question: {s.question}</Text>
        {s.channel === "centre_link" && <Text style={styles.detail}>Diagnostic centre link included</Text>}
        {s.files.map((file) => <Text key={file.uri} style={styles.detail}>{file.name}</Text>)}
      </Card>
      <Card style={styles.card}>
        <SectionLabel>{submission ? "Server quote" : "Estimated fee"}</SectionLabel>
        <DataState loading={boot.isLoading} error={boot.isError} onRetry={() => boot.refetch()}
          empty={total === null} emptyMessage="Pricing is unavailable.">
          {total !== null && <Text style={styles.amount}>{formatAmount(total)}</Text>}
        </DataState>
        {!!submission?.urgentMessage && <Text style={styles.error} accessibilityRole="alert">{submission.urgentMessage}</Text>}
      </Card>
      <SectionLabel>Consent policies</SectionLabel>
      {!hasPolicy && !boot.isLoading && <Text style={styles.error}>The required policy could not be loaded.</Text>}
      {config?.policies.map((policy) => {
        const key = { second_opinion: "clinicalConsent", research: "improveAi", abha_link: "abhaLink", paid_vault: "paidVault" } as const;
        const field = key[policy.type];
        const vault = policy.type === "paid_vault";
        const note = policy.type === "abha_link"
          ? "Linking requires a verified ABHA account."
          : vault && !canIncludeVault ? "Paid Vault is unavailable for online purchase. This selection adds no fee."
            : vault && s.requestId ? "The Vault selection is fixed for this quote."
              : vault ? `Optional add-on · ${formatAmount(config.vaultAddOn)}` : undefined;
        return <Policy key={policy.type} policy={policy} language={language} value={s[field]} note={note}
          enabled={!busy && !s.submittedConsents && (!vault || !canIncludeVault || !s.requestId)}
          onChange={(value) => s.set({ [field]: value })} />;
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12, padding: 14, gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  copy: { flex: 1, gap: 4 },
  title: { fontWeight: "800", color: colors.text, fontSize: 16 },
  detail: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  amount: { color: colors.primaryDark, fontWeight: "800", fontSize: 25 },
  error: { color: colors.dangerDark, lineHeight: 21, marginBottom: 8 },
});
