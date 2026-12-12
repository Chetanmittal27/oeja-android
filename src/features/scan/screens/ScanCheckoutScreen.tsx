import { useEffect, useRef, useState } from "react";
import { Alert, AppState, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useIsFocused, usePreventRemove } from "@react-navigation/native";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { useQueryClient } from "@tanstack/react-query";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { AppointmentDetailField } from "@/features/care/components/AppointmentDetailField";
import { formatAmount } from "@/features/care/services/appointmentReceipt";
import { demoPaymentMethods, demoRazorpay, paymentMethodLabel, type DemoPayment, type DemoPaymentMethod } from "@/features/care/services/demoRazorpay";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { ApiError, getErrorMessage, toApiError } from "@/services/api/apiError";
import { useUiStore } from "@/store/uiStore";
import { env } from "@/config/env";
import { colors } from "@/theme/colors";
import { ScanReceiptCard } from "../components/ScanReceiptCard";
import { useScanBootstrap, useScanCase } from "../hooks/scanHooks";
import { saveScanDemoPayment, scanDemoReceiptKey, type ScanReceiptDetails } from "../services/scanReceipt";
import { scanService } from "../services/scanService";
import { useScanStore } from "../store/scanStore";

const authorized = (status: string) => status === "authorized_hold" || status === "captured";

export function ScanCheckoutScreen({ navigation, route }: NativeStackScreenProps<AppStackParamList, "ScanCheckout">) {
  const caseId = route.params?.caseId ?? "";
  const s = useScanStore();
  const quote = s.submission?.id === caseId ? s.submission : null;
  const { enabled, uid } = usePatientScope();
  const language = useUiStore((state) => state.language);
  const config = useScanBootstrap().data;
  const qc = useQueryClient();
  const focused = useIsFocused();
  const [method, setMethod] = useState<DemoPaymentMethod | null>(null);
  const [busy, setBusy] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [checkoutUrl, setCheckoutUrl] = useState("");
  const [confirmation, setConfirmation] = useState<{ demo: DemoPayment | null; details: ScanReceiptDetails; saved: boolean; requiresPayment: boolean } | null>(null);
  const inFlight = useRef(false);

  const amount = quote?.amount ?? null;
  const needsAuthorization = !!quote?.requiresPayment && !authorized(status);
  const demo = !!quote && !quote.requiresPayment && env.demoPaymentsEnabled && amount !== null && amount > 0;
  const confirmedCase = useScanCase(confirmation?.requiresPayment ? caseId : undefined);
  const patient = s.dependent?.patientName || config?.members.find((member) => member.accessId === s.familyAccessId)?.name || "Myself";
  const details = { caseNo: quote?.caseNo ?? "", patient, scan: s.scanType,
    tier: s.turnaroundTier === "urgent_1h" ? "Urgent" : "Normal" };
  usePreventRemove(!!busy, () => {});

  useEffect(() => {
    if (!enabled || !focused || !needsAuthorization || busy) return;
    let active = true;
    const refresh = () => {
      void scanService.payment(caseId).then((result) => {
        if (active) setStatus((current) => authorized(current) ? current : result.status);
      }).catch(() => { /* The explicit refresh button reports provider errors. */ });
    };
    refresh();
    const subscription = AppState.addEventListener("change", (state) => { if (state === "active") refresh(); });
    const timer = setInterval(() => { if (AppState.currentState === "active") refresh(); }, 8000);
    return () => { active = false; subscription.remove(); clearInterval(timer); };
  }, [busy, caseId, enabled, focused, needsAuthorization]);

  async function run(label: string, action: () => Promise<void>) {
    if (inFlight.current || !enabled) return;
    inFlight.current = true;
    setBusy(label);
    setError("");
    try { await action(); }
    catch (failure) { setError(getErrorMessage(failure)); }
    finally { inFlight.current = false; setBusy(""); setProgress(null); }
  }

  function prepareRazorpay() {
    void run("Preparing Razorpay checkout…", async () => {
      setCheckoutUrl("");
      const result = await scanService.payment(caseId, true);
      setStatus(result.status);
      if (authorized(result.status)) return;
      const link = new URL(result.checkoutUrl);
      const expected = new URL(env.apiBaseUrl);
      const ticket = link.pathname.match(/^\/api\/scan\/checkout\/([a-f\d]{24})\/\d{13}\/[a-f\d]{64}$/i);
      if (link.protocol !== "https:" || link.username || link.password || link.search || link.hash ||
          ticket?.[1] !== caseId || (!__DEV__ && link.origin !== expected.origin)) {
        throw new ApiError("validation", "The payment link could not be opened safely.");
      }
      setCheckoutUrl(link.href);
    });
  }

  function submit() {
    if (!quote || amount === null || needsAuthorization || !s.clinicalConsent || confirmation) return;
    if (demo && !s.demoPayment && !method) {
      setError("Choose a payment method to continue.");
      return;
    }
    void run("Submitting scan case…", async () => {
      const draft = useScanStore.getState();
      const payment = demo ? draft.demoPayment ?? demoRazorpay.pay(amount, "Online", method) : null;
      if (payment && !draft.demoPayment) s.set({ demoPayment: payment });

      if (draft.channel === "centre_link" && !draft.linkSubmitted) {
        await scanService.submitCentreLink(caseId, draft);
        if (useScanStore.getState().submission?.id !== caseId) return;
        s.set({ linkSubmitted: true });
      }
      const isPrimary = (role: string) => role === "scan_dicom" || role === "film_photo";
      const files = [...draft.files].sort((a, b) => Number(isPrimary(a.role)) - Number(isPrimary(b.role)));
      for (const [index, file] of files.entries()) {
        const current = useScanStore.getState();
        if (current.submission?.id !== caseId) return;
        if (current.uploaded.includes(file.uri)) continue;
        setBusy(`Uploading file ${index + 1} of ${files.length}`);
        setProgress(null);
        await retryConnection(() => scanService.uploadFiles(caseId, [file], draft, setProgress));
        if (useScanStore.getState().submission?.id !== caseId) return;
        s.set({ uploaded: [...current.uploaded, file.uri] });
      }

      setBusy("Recording consent and submitting…");
      setProgress(null);
      // A lost response can mean consent was recorded. A retry must send the same choices.
      const consents = draft.submittedConsents ?? {
        language, research: draft.improveAi, abhaLink: draft.abhaLink,
        paidVault: quote.requiresPayment && quote.includesPaidVault, isMinorOrManaged: !!draft.dependent,
      };
      s.set({ submittedConsents: consents });
      let saved = await retryConnection(() => scanService.submitConsents(caseId, consents, payment?.method));
      if (useScanStore.getState().submission?.id !== caseId) return;
      if (payment) {
        qc.setQueryData(scanDemoReceiptKey(uid, caseId), payment);
        try {
          await saveScanDemoPayment(uid, caseId, payment);
          saved = true;
        } catch { /* The case was submitted. A copy can still be downloaded now. */ }
      }
      if (useScanStore.getState().submission?.id !== caseId) return;
      void qc.invalidateQueries({ queryKey: ["patient", uid, "scan"] });
      setConfirmation({ demo: payment, details, saved, requiresPayment: quote.requiresPayment });
      s.reset();
    });
  }

  async function retryConnection<T>(request: () => Promise<T>): Promise<T> {
    for (const delay of [1_500, 3_000, 5_000]) {
      try {
        return await request();
      } catch (error) {
        if (toApiError(error).kind !== "network") throw error;
        setBusy("Reconnecting to OejaScan…");
        await new Promise((resolve) => setTimeout(resolve, delay));
        if (useScanStore.getState().submission?.id !== caseId) throw error;
      }
    }
    return request();
  }

  function viewCase() {
    navigation.reset({ index: 1, routes: [{ name: "MainTabs", params: { screen: "ScanHome" } }, { name: "ScanStatus", params: { caseId } }] });
  }

  if (confirmation) {
    const liveReceipt = confirmedCase.data?.paymentReceipt;
    return (
      <Screen>
        <PageHeader title="Scan case submitted" onBack={viewCase} />
        <CareFlowBanner title="Case submitted" subtitle={confirmation.details.caseNo} icon="check-circle-outline" />
        {confirmation.demo && <ScanReceiptCard details={confirmation.details} demo={confirmation.demo} />}
        {confirmation.demo && !confirmation.saved && <Text style={styles.error}>Download your receipt now. It could not be saved for later.</Text>}
        {liveReceipt && <ScanReceiptCard details={confirmation.details} verified={liveReceipt} />}
        {confirmation.requiresPayment && !liveReceipt && (
          <DataState loading={confirmedCase.isLoading} error={confirmedCase.isError} onRetry={() => confirmedCase.refetch()}>
            <Text style={styles.detail}>Your verified payment will appear in the scan case.</Text>
          </DataState>
        )}
        <PrimaryButton label="View scan case" onPress={viewCase} />
      </Screen>
    );
  }

  if (!quote || amount === null || !enabled) {
    return (
      <Screen>
        <PageHeader title="OejaScan checkout" />
        <Text style={styles.detail}>The quote is unavailable. Return to the case review to continue.</Text>
        <PrimaryButton label="Return to OejaScan" onPress={() => navigation.navigate("MainTabs", { screen: "ScanHome" })} />
      </Screen>
    );
  }

  const label = needsAuthorization ? checkoutUrl ? "Open Razorpay" : "Prepare Razorpay checkout"
    : s.demoPayment ? "Retry case submission" : demo ? `Pay ${formatAmount(amount)} in demo` : "Submit case";
  const confirmDemo = () => {
    if (!method) { setError("Choose a payment method to continue."); return; }
    Alert.alert("Confirm demo payment", `${formatAmount(amount)} via ${paymentMethodLabel(method)}. No money will be charged.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Confirm payment", onPress: submit },
    ]);
  };
  const action = !needsAuthorization ? demo && !s.demoPayment ? confirmDemo : submit : checkoutUrl
    ? () => { setError(""); void Linking.openURL(checkoutUrl).catch(() => setError("Could not open Razorpay. Refresh the checkout link and try again.")); }
    : prepareRazorpay;

  return (
    <Screen footer={<>
      {!!error && <Text style={styles.error} accessibilityRole="alert">{error}</Text>}
      <PrimaryButton label={busy || label} onPress={busy ? undefined : action} />
    </>}>
      <PageHeader title="OejaScan checkout" />
      <CareFlowBanner title="Payment" subtitle={quote.caseNo} icon="credit-card-outline" />
      <Card style={[styles.card, styles.summary]}>
        <Text style={styles.detail}>{quote.requiresPayment ? "Amount to authorize" : "Scan fee"}</Text>
        <Text style={styles.amount}>{formatAmount(amount)}</Text>
        <AppointmentDetailField label="Patient" value={patient} />
        <AppointmentDetailField label="Scan" value={s.scanType} />
        <AppointmentDetailField label="Files selected" value={s.channel === "centre_link" ? "Diagnostic centre link" : String(s.files.length)} />
        {!!quote.urgentMessage && <Text style={styles.error} accessibilityRole="alert">{quote.urgentMessage}</Text>}
        {quote.includesPaidVault && <Text style={styles.detail}>Paid Vault is included in this quote.</Text>}
        <Text style={styles.detail}>{quote.requiresPayment
          ? needsAuthorization ? "Authorize the hold in Razorpay. Return here to verify it and submit your scan." : "Payment authorization verified. You can now submit your scan."
          : demo ? "Razorpay demo. No payment details are needed and no money will be charged."
            : "Online payment is unavailable for this case. You can submit without payment."}</Text>
      </Card>
      {needsAuthorization && checkoutUrl && (
        <Card style={styles.card}>
          <Text style={styles.detail}>After completing Razorpay, return here and check the payment status.</Text>
          <PrimaryButton label="Check payment status" variant="outline" onPress={busy ? undefined : () => void run("Checking payment…", async () => {
            const result = await scanService.payment(caseId);
            setStatus(result.status);
            if (!authorized(result.status)) setError("Authorization is still pending. Complete Razorpay, then check again.");
          })} />
          <PrimaryButton label="Refresh checkout link" variant="outline" onPress={busy ? undefined : prepareRazorpay} />
        </Card>
      )}
      {demo && (
        <Card style={styles.card}>
          <SectionLabel>Choose a payment method</SectionLabel>
          {demoPaymentMethods("Online").map((option) => {
            const selected = (s.demoPayment?.method ?? method) === option.id;
            return (
              <Pressable key={option.id} accessibilityRole="radio" accessibilityState={{ checked: selected, disabled: !!busy || !!s.demoPayment }}
                disabled={!!busy || !!s.demoPayment} onPress={() => { setMethod(option.id); setError(""); }}
                style={[styles.method, selected && styles.selected]}>
                <MaterialCommunityIcons name={option.icon} size={22} color={colors.primary} />
                <View style={styles.methodCopy}>
                  <Text style={styles.methodLabel}>{option.label}</Text>
                  <Text style={styles.detail}>{option.description}</Text>
                </View>
                <MaterialCommunityIcons name={selected ? "radiobox-marked" : "radiobox-blank"} size={22} color={colors.primary} />
              </Pressable>
            );
          })}
          {s.demoPayment && <Text style={styles.detail}>The demo payment is recorded. Retry to finish submitting your scan.</Text>}
        </Card>
      )}
      {!!busy && <Text style={styles.detail} accessibilityLiveRegion="polite">{busy}{progress === null ? "" : ` · ${progress}% transferred`}</Text>}
      {!!error && s.uploaded.length > 0 && <Text style={styles.detail}>Files already received are kept when you retry.</Text>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, marginBottom: 12 },
  summary: { backgroundColor: colors.primaryLight },
  amount: { fontSize: 34, color: colors.primaryDark, fontWeight: "800" },
  detail: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  error: { color: colors.dangerDark, lineHeight: 20, marginBottom: 8 },
  method: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  selected: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  methodCopy: { flex: 1, gap: 2 },
  methodLabel: { color: colors.text, fontWeight: "700" },
});
