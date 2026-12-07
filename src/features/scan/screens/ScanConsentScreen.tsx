import { useEffect, useRef, useState } from "react";
import { AppState, Linking, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useIsFocused, useNavigation, usePreventRemove } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useScanBootstrap } from "@/features/scan/hooks/scanHooks";
import { scanService } from "@/features/scan/services/scanService";
import { useScanDemoReceipts, useScanStore } from "@/features/scan/store/scanStore";
import { demoPaymentMethods, demoRazorpay, paymentMethodLabel, type DemoPaymentMethod } from "@/features/care/services/demoRazorpay";
import { useUiStore } from "@/store/uiStore";
import { ApiError, getErrorMessage } from "@/services/api/apiError";
import { env } from "@/config/env";
import { colors } from "@/theme/colors";
import type { ScanPolicy } from "../types/scanTypes";

function Policy({ policy, language, enabled, value, onChange }: {
  policy: ScanPolicy;
  language: "en" | "hi";
  enabled: boolean;
  value: boolean;
  onChange?: (value: boolean) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const title = language === "hi" ? policy.titleHi : policy.title;
  const text = language === "hi" ? policy.textHi : policy.text;
  return (
    <Card style={styles.card}>
      <View style={styles.row}>
        <View style={styles.copy}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.detail}>{policy.type === "second_opinion" ? "Required" : "Optional"} · {policy.version} · {language === "hi" ? "Hindi" : "English"}</Text>
        </View>
        <Switch accessibilityLabel={title} value={value} disabled={!enabled || !onChange} onValueChange={onChange} />
      </View>
      <PrimaryButton variant="outline" label={expanded ? "Hide policy" : "Read this policy"} onPress={() => setExpanded(!expanded)} />
      {expanded && <Text style={styles.detail}>{text}</Text>}
      {policy.type === "abha_link" && <Text style={styles.detail}>External ABHA linking is unavailable here.</Text>}
    </Card>
  );
}

const amountLabel = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;
const paid = (status: string) => status === "authorized_hold" || status === "captured";
const createRequestId = () => globalThis.crypto?.randomUUID?.() ??
  `scan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function ScanConsentScreen() {
  const navigation = useNavigation<any>();
  const focused = useIsFocused();
  const s = useScanStore();
  const boot = useScanBootstrap();
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const language = useUiStore((state) => state.language);
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [paymentStatus, setPaymentStatus] = useState("");
  const [error, setError] = useState("");
  const [method, setMethod] = useState<DemoPaymentMethod | null>(null);
  const inFlight = useRef(false);
  const submission = s.submission;
  const config = boot.data;
  const base = config?.prices[s.scanType];
  const surcharge = s.turnaroundTier === "urgent_1h" ? config?.urgentSurcharge ?? 0 : 0;
  const total = submission ? submission.amount : base === undefined ? null : base + surcharge + (s.paidVault ? config?.vaultAddOn ?? 0 : 0);
  const needsPayment = submission?.requiresPayment === true && !paid(paymentStatus);
  // Without verified backend payment, the simulated Razorpay checkout stands in (development and preview builds only).
  const demoDue = !!submission && !submission.requiresPayment && env.demoPaymentsEnabled && (submission.amount ?? 0) > 0;
  const needsDemo = demoDue && !s.demoPayment;
  const hasPolicy = !!config?.policies.some((policy) => policy.type === "second_opinion" && policy.version &&
    (language === "hi" ? policy.textHi : policy.text));
  usePreventRemove(!!busy, () => {});

  useEffect(() => {
    if (!focused || !submission?.id || !needsPayment) return;
    let active = true;
    const refresh = () => {
      void scanService.payment(submission.id).then((state) => {
        if (active) setPaymentStatus(state.status);
      }).catch(() => { /* Manual checkout and refresh retain the provider error. */ });
    };
    refresh();
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") refresh(); });
    const timer = setInterval(() => { if (AppState.currentState === "active") refresh(); }, 8000);
    return () => { active = false; subscription.remove(); clearInterval(timer); };
  }, [focused, submission?.id, needsPayment]);

  async function run(label: string, action: () => Promise<void>) {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(label);
    setError("");
    try { await action(); }
    catch (failure) { setError(getErrorMessage(failure)); }
    finally { setBusy(""); setProgress(null); inFlight.current = false; }
  }

  function prepare() {
    const modality = config?.modalities[s.scanType];
    if (!modality) return;
    void run("Requesting case quote…", async () => {
      const requestId = useScanStore.getState().requestId ?? createRequestId();
      s.set({ requestId });
      const created = await scanService.createCase(s, language, modality, requestId, s.paidVault);
      s.set({ submission: created });
      void qc.invalidateQueries({ queryKey: ["patient", uid, "scan", "cases"] });
    });
  }

  function openPayment() {
    if (!submission) return;
    void run("Preparing payment…", async () => {
      const result = await scanService.payment(submission.id, true);
      setPaymentStatus(result.status);
      if (paid(result.status)) return;
      const checkout = new URL(result.checkoutUrl);
      const expected = new URL(env.apiBaseUrl);
      if (checkout.protocol !== "https:" || checkout.username || checkout.password ||
          !checkout.pathname.includes("/scan/checkout/") || (!__DEV__ && checkout.origin !== expected.origin)) {
        throw new ApiError("validation", "The payment link could not be opened safely.");
      }
      await Linking.openURL(checkout.href);
    });
  }

  function submit() {
    if (!submission || needsPayment || needsDemo || !s.clinicalConsent || !hasPolicy) return;
    void run("Submitting case…", async () => {
      const caseId = submission.id;
      let draft = useScanStore.getState();

      if (draft.channel === "centre_link" && !draft.linkSubmitted) {
        await scanService.submitCentreLink(caseId, draft);
        s.set({ linkSubmitted: true });
      }

      const files = [...draft.files].sort((a, b) => Number(a.role === "scan_dicom" || a.role === "film_photo") -
        Number(b.role === "scan_dicom" || b.role === "film_photo"));
      for (const [index, file] of files.entries()) {
        if (useScanStore.getState().uploaded.includes(file.uri)) continue;
        setBusy(`Uploading file ${index + 1} of ${files.length}`);
        setProgress(null);
        await scanService.uploadFiles(caseId, [file], draft, setProgress);
        s.set({ uploaded: [...useScanStore.getState().uploaded, file.uri] });
      }

      setBusy("Recording consent and submitting…");
      setProgress(null);
      draft = useScanStore.getState();
      if (!draft.consentSubmitted) {
        await scanService.submitConsents(caseId, {
          language, research: draft.improveAi, paidVault: draft.paidVault && submission.requiresPayment,
          isMinorOrManaged: !!draft.dependent,
        });
        s.set({ consentSubmitted: true });
      }
      void qc.invalidateQueries({ queryKey: ["patient", uid, "scan"] });
      if (draft.demoPayment) useScanDemoReceipts.getState().add(caseId, draft.demoPayment);
      s.reset();
      // Drop the intake screens from history so Back from the case returns to About OejaScan.
      navigation.reset({ index: 1, routes: [{ name: "MainTabs", params: { screen: "ScanHome" } }, { name: "ScanStatus", params: { caseId } }] });
    });
  }

  function payDemo() {
    if (!submission || submission.amount === null || !method) return;
    try { s.set({ demoPayment: demoRazorpay.pay(submission.amount, "Online", method) }); }
    catch (failure) { setError(getErrorMessage(failure)); }
  }

  const primaryLabel = !submission ? "Prepare case quote" : needsPayment ? "Authorize payment hold"
    : needsDemo ? (method ? "Simulate payment" : "Choose a payment method") : "Submit case";
  const action = !submission ? prepare : needsPayment ? openPayment : needsDemo ? payDemo : submit;
  const actionReady = needsDemo ? !!method : true;

  return (
    <Screen footer={<PrimaryButton label={busy || primaryLabel} onPress={enabled && s.clinicalConsent && hasPolicy && !busy && total !== null && actionReady ? action : undefined} />}>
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
          {total !== null && <Text style={styles.amount}>{amountLabel(total)}</Text>}
        </DataState>
        {!!submission?.urgentMessage && <Text style={styles.error} accessibilityRole="alert">{submission.urgentMessage}</Text>}
        {submission?.requiresPayment
          ? <Text style={styles.detail}>{paid(paymentStatus) ? "The backend verified your authorization." : "Authorize the hold before uploading and submitting. Capture occurs on report delivery."}</Text>
          : <Text style={styles.detail}>{config?.paymentAvailable && !submission ? "The backend confirms the final fee when it prepares your case." : "Online payment is unavailable for this case. No payment is taken."}</Text>}
        {demoDue && !needsPayment && <Text style={styles.detail}>{s.demoPayment
          ? `Demo payment recorded (${paymentMethodLabel(s.demoPayment.method)}). Nothing was charged.`
          : "Online payment is not enabled on this server. Use the Razorpay demo below. Nothing is charged."}</Text>}
        {needsPayment && <PrimaryButton variant="outline" label="Refresh payment status" onPress={busy ? undefined : () => void run("Checking payment…", async () => {
          const state = await scanService.payment(submission!.id);
          setPaymentStatus(state.status);
        })} />}
      </Card>

      {needsDemo && (
        <Card style={styles.card}>
          <SectionLabel>Razorpay demo checkout</SectionLabel>
          <Text style={styles.detail}>Pick a method to simulate paying {total !== null ? amountLabel(total) : "the fee"}. No money moves and no payment details are needed.</Text>
          {demoPaymentMethods("Online").map((option) => (
            <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: method === option.id }}
              onPress={() => setMethod(option.id)} style={[styles.method, method === option.id && styles.selected]}>
              <MaterialCommunityIcons name={option.icon} size={22} color={colors.primary} />
              <Text style={styles.methodLabel}>{option.label}</Text>
              <MaterialCommunityIcons name={method === option.id ? "radiobox-marked" : "radiobox-blank"} size={22} color={colors.primary} />
            </Pressable>
          ))}
        </Card>
      )}

      <SectionLabel>Consent policies</SectionLabel>
      {!hasPolicy && !boot.isLoading && <Text style={styles.error}>The required policy could not be loaded.</Text>}
      {config?.policies.map((policy) => {
        const type = policy.type;
        const value = type === "second_opinion" ? s.clinicalConsent : type === "research" ? s.improveAi : type === "paid_vault" && s.paidVault;
        const onChange = type === "second_opinion" ? (clinicalConsent: boolean) => s.set({ clinicalConsent })
          : type === "research" ? (improveAi: boolean) => s.set({ improveAi })
            : type === "paid_vault" && config.paymentAvailable && !s.requestId && config.vaultAddOn > 0 ? (paidVault: boolean) => s.set({ paidVault })
              : undefined;
        return <Policy key={type} policy={policy} language={language} value={value} enabled={!busy && !s.consentSubmitted} onChange={onChange} />;
      })}
      {!!busy && <Text style={styles.title} accessibilityLiveRegion="polite">{busy}{progress !== null ? ` · ${progress}% transferred` : ""}</Text>}
      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      {submission && error && <Text style={styles.detail}>Retry to continue this case. Confirmed uploads are kept.</Text>}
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
  method: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  selected: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  methodLabel: { flex: 1, color: colors.text, fontWeight: "700" },
  error: { color: colors.dangerDark, lineHeight: 21, marginBottom: 8 },
});
