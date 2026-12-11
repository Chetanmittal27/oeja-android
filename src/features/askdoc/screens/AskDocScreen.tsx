import { SpecialtySearch } from "@/features/care/components/SpecialtySearch";
import { openZoom } from "@/features/care/services/zoomLink";
import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { StackActions, useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Avatar, Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { ReceiptDownloadButton } from "@/components/ui/ReceiptDownloadButton";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useFullProfile } from "@/features/profile/hooks/profileHooks";
import { digitsOnly, sanitizeText } from "@/security/sanitize";
import { ApiError, toApiError } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { AskDocPreviewCheckout } from "../components/AskDocPreviewCheckout";
import { AskDocProgress } from "../components/AskDocProgress";
import { checkoutKey, doctorKey, useAskDoc } from "../hooks/useAskDoc";
import { saveAskDocPaidReceipt } from "../services/askDocReceipt";
import { askDocService, type AskDocCheckout, type AskDocDoctor, type GuestSession, type OtpTiming } from "../services/askDocService";

type Stage = "landing" | "details" | "otp" | "consultation" | "preview";
const currency = (rupees: number) => `₹${rupees.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const masked = (phone: string) => phone ? `••••••${phone.slice(-4)}` : "";
const pending = (status?: string) => status && !["confirmed", "expired", "cancelled"].includes(status);
const secondsLeft = (deadline: number, now: number) => Math.max(0, Math.ceil((deadline - now) / 1000));

function DoctorCard({ doctor, selected, onPress }: { doctor: AskDocDoctor; selected: boolean; onPress: () => void }) {
  const initials = doctor.name.replace(/^Dr\.\s*/, "").split(/\s+/).map((part) => part[0]).slice(0, 2).join("");
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: selected }} onPress={onPress}
      style={[styles.choice, selected && styles.choiceSelected]}>
      <Avatar letter={initials} bg={colors.primaryLight} fg={colors.primaryDark} size={46} />
      <View style={styles.grow}>
        <View style={styles.doctorHeading}>
          <Text style={styles.title}>{doctor.name}</Text>
          <Text style={styles.online}>Online</Text>
        </View>
        <Text style={styles.copy}>{[doctor.specialty, doctor.qualifications.join(", "), doctor.experience === null ? "" : `${doctor.experience} years of experience`].filter(Boolean).join(" · ")}</Text>
        {!!doctor.reviews && doctor.rating !== null && <Text style={styles.copy}>★ {doctor.rating.toFixed(1)} ({doctor.reviews})</Text>}
        {!!doctor.bio && <Text style={styles.copy}>{doctor.bio}</Text>}
        <Text style={styles.amount}>{doctor.fee !== null && doctor.fee > 0 ? currency(doctor.fee) : "Fee unavailable"}</Text>
      </View>
      <MaterialCommunityIcons name={selected ? "radiobox-marked" : "radiobox-blank"} color={colors.primary} size={22} />
    </Pressable>
  );
}

export function AskDocScreen() {
  const navigation = useNavigation<any>();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const registered = user?.role === "patient" && !user.isDemoUser;
  const profile = useFullProfile();
  const [stage, setStage] = useState<Stage>("landing");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [otp, setOtp] = useState("");
  const [guestId, setGuestId] = useState("");
  const [otpDelivery, setOtpDelivery] = useState<OtpTiming["delivery"]>("sms");
  const [previewDoctor, setPreviewDoctor] = useState<AskDocDoctor>();
  const [guest, setGuest] = useState<GuestSession>();
  const [registeredNumber, setRegisteredNumber] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState(0);
  const [resendAt, setResendAt] = useState(0);
  const [clock, setClock] = useState(Date.now);
  const [selectedId, setSelectedId] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [showPrevious, setShowPrevious] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const submitting = useRef(false);
  const mobileInput = useRef<TextInput>(null);
  const session = registered ? { scope: user.id } : guest;
  const { doctors, checkout: checkoutQuery } = useAskDoc(session, stage === "consultation" || (registered && stage === "landing"));
  const preview = checkoutQuery.data?.preview === true;
  const latest = checkoutQuery.data?.checkout;
  const checkout = latest && (pending(latest.status) || showPrevious) ? latest : null;
  const availableDoctors = doctors.data ?? [];
  const specialtyOf = (doctor: AskDocDoctor) => doctor.specialty.trim() || "General";
  const specialties = [...new Set(availableDoctors.map(specialtyOf))].sort((a, b) => a.localeCompare(b));
  const matchingDoctors = specialty ? availableDoctors.filter((doctor) => specialtyOf(doctor) === specialty) : availableDoctors;
  const selected = matchingDoctors.find((doctor) => doctor.id === selectedId);
  const canStart = (preview || checkoutQuery.data?.available) && !checkoutQuery.isError && selected && selected.fee !== null && selected.fee > 0;
  const steps = registered ? ["Details", "Doctor", "Checkout"] : ["Details", "Verify", "Doctor", "Checkout"];
  const resendSeconds = secondsLeft(resendAt, clock);
  const expirySeconds = secondsLeft(otpExpiresAt, clock);

  useEffect(() => {
    if (stage !== "otp" && !guest && !resendAt) return;
    const timer = setInterval(() => {
      const now = Date.now();
      setClock(now);
      if (stage !== "otp" && resendAt && resendAt <= now) setResendAt(0);
    }, 1000);
    return () => clearInterval(timer);
  }, [stage, guest, resendAt]);

  const guestRejected = [doctors.error, checkoutQuery.error].some((result) =>
    result instanceof ApiError && result.kind === "unauthorized");

  useEffect(() => {
    if (!guest || (!guestRejected && clock < guest.expiresAt)) return;
    setGuest(undefined);
    setOtp("");
    setShowPrevious(false);
    setStage("details");
    setError("Your guest session expired. Verify your phone again to recover any existing checkout.");
  }, [guest, clock, guestRejected]);

  const applyTiming = (timing: OtpTiming, requestedAt: number) => {
    setClock(Date.now());
    setOtpExpiresAt(requestedAt + timing.expiresInMs);
    setOtpDelivery(timing.delivery);
    setResendAt(requestedAt + timing.resendAfterMs);
  };

  const run = async (label: string, task: () => Promise<void>) => {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(label);
    setError("");
    try {
      await task();
    } catch (failure) {
      const problem = toApiError(failure);
      if (problem.retryAfterMs) {
        setClock(Date.now());
        setResendAt((current) => Math.max(current, Date.now() + problem.retryAfterMs!));
      }
      if (guest && problem.kind === "unauthorized") {
        setGuest(undefined);
        setStage("details");
        setError("Your guest session expired. Verify your phone again to recover your checkout.");
      } else {
        setError(problem.message);
      }
    } finally {
      submitting.current = false;
      setBusy("");
    }
  };

  const goBack = () => {
    if (submitting.current) return;
    setError("");
    if (stage === "preview") setStage("consultation");
    else if (stage === "consultation") setStage("details");
    else if (stage === "otp") { setOtp(""); setStage("details"); }
    else if (stage === "details") setStage("landing");
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate(registered ? "MainTabs" : "Welcome");
  };

  function signIn() {
    if (user?.isDemoUser) signOut();
    else navigation.replace("EmailSignIn");
  }

  function navigateToLink(url: string, message: string) {
    void Linking.openURL(url).catch(() => setError(message));
  }

  async function showCheckout(result: AskDocCheckout) {
    await queryClient.cancelQueries({ queryKey: checkoutKey(session) });
    queryClient.setQueryData(checkoutKey(session), (previous: typeof checkoutQuery.data) =>
      ({ available: previous?.available ?? false, preview: previous?.preview ?? false, checkout: result }));
    setShowPrevious(true);
  }

  async function startCheckout() {
    if (!session || !canStart) return;
    const requestedId = selected.id;
    await run("Preparing checkout…", async () => {
      const refreshed = await queryClient.fetchQuery({
        queryKey: doctorKey(session), queryFn: ({ signal }) => askDocService.doctors(session, signal),
      });
      const doctor = refreshed.find((item) => item.id === requestedId);
      if (!doctor || doctor.fee === null || doctor.fee <= 0) {
        throw new ApiError("conflict", "That doctor or consultation fee is no longer available. Choose another doctor.");
      }
      if (preview) {
        setPreviewDoctor(doctor);
        setStage("preview");
        return;
      }
      await showCheckout(await askDocService.start(session, requestedId, sanitizeText(symptoms, 500, { multiline: true })));
    });
  }

  const errorMessage = error ? (
    <View style={styles.errorBox}>
      <MaterialCommunityIcons name="alert-circle-outline" size={21} color={colors.dangerDark} />
      <Text style={styles.errorCopy} accessibilityRole="alert">{error}</Text>
    </View>
  ) : null;
  const secondsLabel = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

  const patientName = registered ? profile.data?.name || user.name : guest?.name ?? "";
  const canRequestCode = !busy && !resendSeconds && name.trim().length >= 2 && /^[6-9]\d{9}$/.test(phone);
  const canVerifyCode = !busy && otp.length === 6 && expirySeconds > 0;

  function submitDetails() {
    if (busy) return;
    if (registered || guest) {
      if (registered && !profile.data) return;
      setError("");
      setStage("consultation");
      return;
    }
    if (registeredNumber) { signIn(); return; }
    if (!canRequestCode) {
      if (!resendSeconds) setError("Enter your full name and a valid 10-digit mobile number.");
      return;
    }
    void run("Sending code…", async () => {
      const requestedAt = Date.now();
      const result = await askDocService.requestOtp(sanitizeText(name, 80), phone);
      if (result.registered) { setRegisteredNumber(true); return; }
      setGuestId(result.guestId);
      applyTiming(result, requestedAt);
      setOtp("");
      setStage("otp");
    });
  }

  function verifyCode() {
    if (!canVerifyCode) {
      if (!busy && expirySeconds > 0) setError("Enter all six digits to continue.");
      return;
    }
    void run("Verifying…", async () => {
      const verified = await askDocService.verifyOtp(guestId, otp);
      setClock(Date.now());
      setGuest(verified);
      setOtp("");
      setResendAt(0);
      setStage("consultation");
    });
  }

  if (stage === "preview" && previewDoctor) {
    const finishPreview = () => navigation.dispatch(registered
      ? StackActions.popTo("MainTabs", { screen: "Home" })
      : StackActions.popTo("Welcome"));
    return <AskDocPreviewCheckout doctor={previewDoctor} patient={patientName} steps={steps} onBack={goBack} onDone={finishPreview} />;
  }

  if (stage === "landing") {
    return (
      <Screen key="landing">
        <PageHeader title="AskDoc" onBack={goBack} />
        <Card style={[styles.card, styles.hero]}>
          <View style={styles.heroTile}><MaterialCommunityIcons name="stethoscope" size={30} color={colors.white} /></View>
          <Text style={styles.heading}>Find a doctor</Text>
          <Text style={styles.heroCopy}>Browse doctors who are online and review their consultation fees.</Text>
          {registered && doctors.data && (
            <Text style={styles.heroCopy}>{doctors.data.length ? `${doctors.data.length} available now` : "No doctors are available right now"}</Text>
          )}
        </Card>
        {preview && <Text style={styles.previewNote}>Demo checkout is available. Video consultations are coming soon.</Text>}
        <PrimaryButton label="Get started" onPress={() => setStage("details")} />
        {registered && <PrimaryButton label="Ask the health assistant" variant="outline" onPress={() => navigation.navigate("Symptoms")} />}
        <Text style={styles.notice}>For a medical emergency, seek urgent help. AskDoc is for non-emergency consultations.</Text>
      </Screen>
    );
  }

  if (stage === "details") {
    const profileReady = !!profile.data;
    return (
      <Screen key="details">
        <PageHeader title="AskDoc" onBack={goBack} />
        <CareFlowBanner title="Your details" subtitle="Tell us who the consultation is for" icon="account-outline">
          <AskDocProgress steps={steps} current={0} inverse />
        </CareFlowBanner>
        <Card style={styles.card}>
          {registered ? (
            <DataState loading={profile.isLoading} error={!profileReady && profile.isError} onRetry={() => profile.refetch()}>
              <Text style={styles.title}>{profile.data?.name || user.name}</Text>
              {!!profile.data?.phone && <Text style={styles.copy}>Mobile {masked(profile.data.phone)}</Text>}
            </DataState>
          ) : guest ? (
            <>
              <Text style={styles.title}>{guest.name}</Text>
              <Text style={styles.copy}>Verified mobile {masked(guest.phone)}</Text>
            </>
          ) : (
            <>
              <Text style={styles.label}>Full name</Text>
              <TextInput accessibilityLabel="Full name" value={name} onChangeText={setName} placeholder="Enter your full name"
                placeholderTextColor={colors.muted} style={styles.input} autoComplete="name" maxLength={80} editable={!busy}
                returnKeyType="next" onSubmitEditing={() => mobileInput.current?.focus()} />
              <Text style={styles.label}>Indian mobile number</Text>
              <View style={styles.phoneInput}>
                <Text style={styles.countryCode}>+91</Text>
                <TextInput ref={mobileInput} accessibilityLabel="Indian mobile number" value={phone}
                  onChangeText={(value) => { setPhone(digitsOnly(value, 10)); setRegisteredNumber(false); setError(""); }}
                  placeholder="10-digit mobile number" placeholderTextColor={colors.muted} style={styles.phoneField}
                  keyboardType="phone-pad" autoComplete="tel-national" maxLength={10} editable={!busy}
                  returnKeyType="go" onSubmitEditing={submitDetails} />
              </View>
            </>
          )}
          <Text style={styles.label}>Reason for consultation (optional)</Text>
          <TextInput accessibilityLabel="Reason for consultation" value={symptoms} onChangeText={setSymptoms}
            placeholder="Share what you’d like the doctor to know" placeholderTextColor={colors.muted}
            style={[styles.input, styles.multiline]} multiline maxLength={500} editable={!busy}
            returnKeyType="go" submitBehavior="submit" blurOnSubmit onSubmitEditing={submitDetails} />
          <Text style={styles.copy}>Share only the details you want the doctor to know.</Text>
        </Card>
        {errorMessage}
        {registeredNumber && !registered ? (
          <>
            <Text style={styles.notice}>This mobile number is linked to an Oeja account.</Text>
            <PrimaryButton label="Sign in to continue" onPress={signIn} />
          </>
        ) : registered || guest ? (
          <PrimaryButton label="Find available doctors" onPress={!registered || profileReady ? submitDetails : undefined} />
        ) : (
          <PrimaryButton label={busy || (resendSeconds > 0 ? `Try again in ${secondsLabel(resendSeconds)}` : "Send verification code")}
            onPress={canRequestCode ? submitDetails : undefined} style={!canRequestCode && styles.disabled} />
        )}
      </Screen>
    );
  }

  if (stage === "otp") {
    return (
      <Screen key="otp">
        <PageHeader title="AskDoc" onBack={goBack} />
        <CareFlowBanner title="Verify your mobile" subtitle={masked(phone)} icon="shield-check-outline">
          <AskDocProgress steps={steps} current={1} inverse />
        </CareFlowBanner>
        <Card style={styles.card}>
          <SectionLabel>Six-digit verification code</SectionLabel>
          <Text style={otpDelivery === "development_log" ? styles.previewNote : styles.copy}>
            {otpDelivery === "development_log" ? "Open the development backend terminal and enter the AskDoc verification code shown there." : "Enter the code sent to your mobile by SMS."}
          </Text>
          <TextInput accessibilityLabel="Six-digit verification code" value={otp}
            onChangeText={(value) => setOtp(digitsOnly(value, 6))} placeholder="000000" placeholderTextColor={colors.muted}
            style={[styles.input, styles.code]} keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" maxLength={6}
            returnKeyType="go" onSubmitEditing={verifyCode} />
          <Text style={styles.copy}>{expirySeconds ? `Code expires in ${secondsLabel(expirySeconds)}` : "This code has expired. Request a new one."}</Text>
          {errorMessage}
          <PrimaryButton label={busy || "Verify code"} onPress={canVerifyCode ? verifyCode : undefined} style={!canVerifyCode && styles.disabled} />
          <PrimaryButton variant="outline" label={resendSeconds ? `Resend in ${secondsLabel(resendSeconds)}` : "Resend code"}
            onPress={!busy && !resendSeconds ? () => void run("Resending…", async () => {
              const requestedAt = Date.now();
              applyTiming(await askDocService.resendOtp(guestId), requestedAt);
              setOtp("");
            }) : undefined} />
        </Card>
      </Screen>
    );
  }

  if (checkout && session) {
    const active = checkout;
    const hasVerifiedPayment = ["paid", "confirming", "confirmed"].includes(active.status);
    return (
      <Screen key="checkout" contentStyle={styles.flow}>
        <PageHeader title="AskDoc" onBack={goBack} />
        <CareFlowBanner title={active.status === "confirmed" ? "Your consultation" : "Review and payment"} icon="credit-card-outline">
          <AskDocProgress steps={steps} current={steps.length - 1} inverse />
        </CareFlowBanner>
        <Card style={styles.card}>
          <SectionLabel>Video consultation</SectionLabel>
          <Text style={styles.title}>{active.doctorName}</Text>
          {!!active.specialty && <Text style={styles.copy}>{active.specialty}</Text>}
          <Text style={styles.amount}>{currency(active.amount / 100)}</Text>
          <Text style={styles.copy} selectable>Reference {active.appointment?.id || active.id}</Text>
        </Card>
        {checkoutQuery.isError && <Text style={styles.error} accessibilityRole="alert">The status could not be refreshed. Check again before starting another payment.</Text>}
        {errorMessage}
        {hasVerifiedPayment && <ReceiptDownloadButton save={() => saveAskDocPaidReceipt(active, patientName)} />}
        {active.status === "preparing" && (
          <Card style={styles.card}>
            <Text style={styles.copy}>Your secure payment link is being prepared.</Text>
            <PrimaryButton label={busy || "Retry payment link"} onPress={!busy && checkoutQuery.data?.available ? () => void run("Preparing checkout…", async () => {
              await showCheckout(await askDocService.start(session, active.doctorId, ""));
            }) : undefined} />
          </Card>
        )}
        {active.status === "awaiting_payment" && (
          <Card style={styles.card}>
            <SectionLabel>Payment pending</SectionLabel>
            <Text style={styles.copy}>Pay on Razorpay, then return here. AskDoc will check the payment automatically. If you already paid, check the status before trying again.</Text>
            <PrimaryButton label="Open Razorpay checkout" icon="lock-outline" onPress={active.paymentUrl && !busy ? () => navigateToLink(active.paymentUrl!, "Couldn’t open Razorpay. Try again.") : undefined} />
            {!active.paymentUrl && <Text style={styles.error}>The payment link is unavailable. Refresh the payment status.</Text>}
            <PrimaryButton label={busy || "Cancel unpaid checkout"} variant="outline" onPress={!busy ? () => void run("Checking cancellation…", async () => {
              await showCheckout(await askDocService.cancel(session, active.id));
            }) : undefined} />
          </Card>
        )}
        {(active.status === "paid" || active.status === "confirming") && (
          <Card style={styles.card}>
            <SectionLabel>Payment verified</SectionLabel>
            <Text style={styles.copy}>{active.status === "confirming" ? "The server is preparing the video consultation." : "Confirm the consultation to generate your Zoom link. This uses the payment already received."}</Text>
            <PrimaryButton label={busy || (active.status === "confirming" ? "Retry confirmation" : "Confirm consultation")}
              onPress={!busy ? () => void run("Confirming consultation…", async () => {
                await showCheckout(await askDocService.confirm(session, active));
              }) : undefined} />
          </Card>
        )}
        {active.status === "confirmed" && (
          <Card style={styles.card}>
            <SectionLabel>Consultation status</SectionLabel>
            <Text style={styles.title}>{active.appointment?.status === "Accepted" ? "Confirmed" : active.appointment?.status || "Awaiting appointment details"}</Text>
            {!!active.appointment?.password && <Text style={styles.copy} selectable>Meeting password {active.appointment.password}</Text>}
            {active.appointment?.status === "Accepted" && active.appointment.meetingLink ? (
              <PrimaryButton label="Join consultation" icon="video-outline"
                onPress={() => void openZoom(active.appointment?.meetingLink).catch(() => setError("The Zoom meeting couldn’t be opened. Try again."))} />
            ) : active.appointment?.status === "Accepted" ? <Text style={styles.error}>The meeting link is unavailable. Refresh or contact support with your reference.</Text> : null}
            {registered && active.appointment && <PrimaryButton label="View appointment details" variant="outline"
              onPress={() => navigation.navigate("PatientAppointmentDetail", { appointmentId: active.appointment!.id })} />}
            <PrimaryButton label="Find another doctor" variant="outline" onPress={() => { setShowPrevious(false); setSelectedId(""); setError(""); }} />
          </Card>
        )}
        {(active.status === "cancelled" || active.status === "expired") && (
          <Card style={styles.card}>
            <Text style={styles.title}>{active.status === "cancelled" ? "Checkout cancelled" : "Payment link expired"}</Text>
            <PrimaryButton label="Choose a doctor" onPress={() => { setShowPrevious(false); setSelectedId(""); setError(""); }} />
          </Card>
        )}
        <PrimaryButton label="Refresh status" variant="outline" onPress={checkoutQuery.isFetching ? undefined : () => void checkoutQuery.refetch()} />
      </Screen>
    );
  }

  return (
    <Screen key="doctors" contentStyle={styles.flow}>
      <PageHeader title="AskDoc" onBack={goBack} />
      <CareFlowBanner title="Available doctors" subtitle="Search by specialty to find an online doctor" icon="stethoscope">
        <AskDocProgress steps={steps} current={registered ? 1 : 2} inverse />
      </CareFlowBanner>
      {latest?.status === "confirmed" && <PrimaryButton label="View last consultation" variant="outline" onPress={() => setShowPrevious(true)} />}
      {checkoutQuery.isError && (
        <Pressable accessibilityRole="button" onPress={() => void checkoutQuery.refetch()}>
          <Text style={styles.error}>Couldn’t check for an existing checkout. Tap to retry.</Text>
        </Pressable>
      )}
      {preview ? <Text style={styles.previewNote}>Razorpay demo · Video consultations coming soon</Text>
        : checkoutQuery.data?.available === false && <Text style={styles.notice}>Payment and video checkout are currently unavailable.</Text>}
      <Card style={styles.card}>
        <SpecialtySearch specialties={specialties} selected={specialty}
          disabled={!!busy || doctors.isLoading || doctors.isError || !specialties.length} onSelect={(value) => {
            setSpecialty(value);
            setSelectedId("");
            setError("");
          }} />
      </Card>
      <DataState loading={doctors.isLoading} error={doctors.isError} empty={!doctors.data?.length}
        emptyMessage="No doctors are available right now. Try refreshing in a moment." onRetry={() => void doctors.refetch()}>
        {!!specialty && !matchingDoctors.length && <Text style={styles.copy}>No doctors in this specialty are online right now.</Text>}
        {matchingDoctors.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} selected={selectedId === doctor.id}
          onPress={() => { if (!busy) { setSelectedId(doctor.id); setError(""); } }} />)}
      </DataState>
      {selected && (
        <Card style={styles.card}>
          <SectionLabel>Consultation summary</SectionLabel>
          <Text style={styles.title}>{selected.name}</Text>
          <Text style={styles.copy}>Video consultation with {registered ? profile.data?.name || user.name : guest?.name}</Text>
          <Text style={styles.amount}>{selected.fee !== null && selected.fee > 0 ? currency(selected.fee) : "Fee unavailable"}</Text>
          {errorMessage}
          <PrimaryButton label={busy || (preview ? "Try demo checkout" : "Prepare secure checkout")} onPress={canStart && !busy ? () => void startCheckout() : undefined} />
        </Card>
      )}
      <PrimaryButton label="Refresh doctors" variant="outline" onPress={doctors.isFetching ? undefined : () => { void doctors.refetch(); void checkoutQuery.refetch(); }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flow: { gap: 10 },
  card: { padding: 16, gap: 12, marginBottom: 12 },
  hero: { backgroundColor: colors.primaryDark, borderColor: colors.primaryDark, padding: 22 },
  heroTile: { alignItems: "center", justifyContent: "center", width: 52, height: 52, borderRadius: 14, backgroundColor: colors.primary },
  heroCopy: { color: colors.primaryLight, fontSize: 15, lineHeight: 22 },
  heading: { color: colors.white, fontSize: 30, fontWeight: "800" },
  title: { color: colors.text, fontSize: 17, fontWeight: "800" },
  copy: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  amount: { color: colors.primaryDark, fontSize: 18, fontWeight: "800" },
  notice: { color: colors.text, fontSize: 14, lineHeight: 21, backgroundColor: colors.primaryLight, borderRadius: 12, padding: 12, marginTop: 12 },
  previewNote: { color: colors.primaryDark, backgroundColor: colors.tealLight, borderRadius: 10, padding: 12, fontSize: 14, lineHeight: 20, marginBottom: 10 },
  error: { color: colors.danger, fontSize: 14, lineHeight: 21, marginBottom: 8 },
  errorBox: { flexDirection: "row", alignItems: "flex-start", gap: 9, backgroundColor: colors.dangerLight, borderRadius: 12, padding: 12, marginBottom: 12 },
  errorCopy: { color: colors.dangerDark, fontSize: 14, lineHeight: 20, flex: 1 },
  label: { color: colors.text, fontSize: 14, fontWeight: "700" },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.inputBg, color: colors.text, padding: 12, fontSize: 16 },
  phoneInput: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: colors.inputBg, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 12 },
  countryCode: { color: colors.textMuted, borderRightWidth: 1, borderRightColor: colors.border, paddingRight: 12 },
  phoneField: { flex: 1, paddingVertical: 12, color: colors.text, fontSize: 16 },
  multiline: { minHeight: 85, textAlignVertical: "top" },
  code: { fontSize: 27, letterSpacing: 9, textAlign: "center", fontVariant: ["tabular-nums"] },
  disabled: { opacity: 0.55 },
  doctorHeading: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 7 },
  online: { color: colors.success, backgroundColor: colors.successLight, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3, fontSize: 11, fontWeight: "800" },
  choice: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surface },
  choiceSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  grow: { flex: 1, gap: 3 },
});
