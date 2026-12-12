import { useRef, useState } from "react";
import { StackActions, useNavigation, usePreventRemove } from "@react-navigation/native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQueryClient } from "@tanstack/react-query";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { useBookAppointment, usePatientScope } from "@/features/home/hooks/homeHooks";
import { patientDashboardService, type AppointmentPrice, type BookingDoctor, type ConsultMode } from "@/features/home/services/patientDashboardService";
import { useFullProfile } from "@/features/profile/hooks/profileHooks";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { demoPaymentMethods, demoRazorpay, paymentMethodLabel, type DemoPayment, type DemoPaymentMethod } from "../services/demoRazorpay";
import { displayDate, formatAmount, receiptQueryKey, saveAppointmentPayment, visitTypeLabel } from "../services/appointmentReceipt";
import { AppointmentDetailField } from "./AppointmentDetailField";
import { ClinicAddress } from "./ClinicAddress";
import { AppointmentReceiptButton } from "./AppointmentReceiptButton";

export interface AppointmentDraft {
  doctor: BookingDoctor;
  price: AppointmentPrice;
  mode: ConsultMode;
  date: string;
  dateLabel: string;
  timeSlot: string;
  timeLabel: string;
}

interface Props {
  draft: AppointmentDraft;
  selectionError: string;
  onEdit: () => void;
}

export function AppointmentCheckout({ draft, selectionError, onEdit }: Props) {
  const navigation = useNavigation();
  const profile = useFullProfile();
  const booking = useBookAppointment();
  const queryClient = useQueryClient();
  const { uid } = usePatientScope();
  const [showPayment, setShowPayment] = useState(false);
  const [method, setMethod] = useState<DemoPaymentMethod | null>(null);
  const [payment, setPayment] = useState<DemoPayment | null>(null);
  const [confirmation, setConfirmation] = useState<{ id: string; saved: boolean } | null>(null);
  const [working, setWorking] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const submitting = useRef(false);
  const { doctor, mode, price } = draft;
  const { totalFee: fee, durationMinutes } = price;
  const clinic = mode === "Offline";
  const visitType = visitTypeLabel(mode);
  const address = clinic ? doctor.clinicAddress || "Unavailable" : "";
  const amount = formatAmount(fee);
  const visitTime = `${draft.dateLabel} · ${draft.timeLabel}${clinic ? "" : ` · ${durationMinutes} min`}`;
  const patient = profile.data;

  const goBack = () => {
    if (submitting.current) return;
    if (!showPayment || selectionError) {
      onEdit();
      return;
    }
    setShowPayment(false);
    setPaymentError("");
    booking.reset();
  };

  usePreventRemove(!confirmation, goBack);

  const canSubmit = !selectionError && !working && (payment !== null || fee === 0 || method !== null);
  const submit = async () => {
    if (!canSubmit || submitting.current || confirmation) return;
    let completedPayment: DemoPayment;
    try {
      completedPayment = payment ?? demoRazorpay.pay(fee, mode, method);
      setPayment(completedPayment);
      setPaymentError("");
    } catch (error) {
      setPaymentError(getErrorMessage(error));
      return;
    }

    submitting.current = true;
    setWorking(true);
    try {
      const input = { doctorId: doctor.id, date: draft.date, timeSlot: draft.timeSlot, mode, durationMinutes, expectedFee: fee };
      let id = await booking.mutateAsync(input);
      let saved = false;
      try {
        if (!id) {
          // Some appointment API responses omit the created record. Link only to an unambiguous match.
          const appointments = await queryClient.fetchQuery({
            queryKey: ["patient", uid, "appointments"],
            queryFn: patientDashboardService.appointments,
          });
          const matches = appointments.filter((item) => item.doctorId === input.doctorId && item.date === input.date &&
            item.timeSlot === input.timeSlot && item.mode === input.mode && item.durationMinutes === durationMinutes && !/^(cancelled|canceled|rejected)$/i.test(item.status));
          if (matches.length === 1) id = matches[0].id;
        }
        if (id) {
          queryClient.setQueryData(receiptQueryKey(uid, id), completedPayment);
          await saveAppointmentPayment(uid, id, completedPayment);
          saved = true;
        }
      } catch {
        // The booking is already confirmed. The receipt can still be downloaded here.
      }
      setConfirmation({ id, saved });
    } catch {
      // Keep the same demo payment if the booking request needs to be retried.
    } finally {
      submitting.current = false;
      setWorking(false);
    }
  };

  if (confirmation && payment) {
    const viewAppointments = () => navigation.dispatch(StackActions.popTo("PatientAppointments"));
    return (
      <Screen key="confirmation">
        <PageHeader title="Appointment confirmed" onBack={viewAppointments} />
        <Card style={styles.card}>
          <MaterialCommunityIcons name="check-circle" size={36} color={colors.success} />
          <Text style={styles.success} accessibilityRole="alert">Appointment booked successfully</Text>
          <Text style={styles.value}>{doctor.name}</Text>
          <Text style={styles.detail}>{visitTime} · {visitType}</Text>
          {clinic ? <ClinicAddress name={doctor.hospital} address={doctor.clinicAddress} /> : (
            <Text style={styles.detail}>Your Zoom link will appear under My appointments after the doctor accepts.</Text>
          )}
        </Card>
        <Card style={styles.card}>
          <SectionLabel>Payment receipt</SectionLabel>
          <AppointmentDetailField label="Consultation fee" value={amount} />
          <AppointmentDetailField label="Payment method" value={paymentMethodLabel(payment.method)} />
          <Text style={styles.detail}>{fee === 0 ? "This appointment did not require payment." : "Demo payment recorded. No money was charged."}</Text>
          {!confirmation.saved && <Text style={styles.error}>Download a copy now. The receipt could not be saved for later.</Text>}
          <AppointmentReceiptButton payment={payment} appointment={{
            id: confirmation.id,
            patientName: patient?.name ?? "",
            doctorName: doctor.name,
            specialty: doctor.specialty || "General",
            date: displayDate(draft.date),
            time: draft.timeLabel,
            durationMinutes: clinic ? undefined : durationMinutes,
            visitType,
            clinic: clinic ? doctor.hospital : "",
            address,
          }} />
        </Card>
        <PrimaryButton label="View my appointments" onPress={viewAppointments} />
      </Screen>
    );
  }

  if (!showPayment) {
    return (
      <Screen key="review">
        <PageHeader title="Appointments" onBack={goBack} />
        <CareFlowBanner title="Review appointment" subtitle={`${draft.dateLabel} · ${draft.timeLabel}`} icon="calendar-check-outline" />
        <Card style={styles.card}>
          <SectionLabel>Patient details</SectionLabel>
          <DataState loading={profile.isLoading} error={!patient && profile.isError} onRetry={() => profile.refetch()}>
            {patient && (
              <>
                <AppointmentDetailField label="Name" value={patient.name} />
                <AppointmentDetailField label="Patient ID" value={patient.oejaId} />
                <AppointmentDetailField label="Phone" value={patient.phone} />
                <AppointmentDetailField label="Email" value={patient.email} />
              </>
            )}
          </DataState>
        </Card>
        <Card style={styles.card}>
          <SectionLabel>Doctor details</SectionLabel>
          <AppointmentDetailField label="Doctor" value={doctor.name} />
          <AppointmentDetailField label="Specialty" value={doctor.specialty || "General"} />
          <AppointmentDetailField label="Designation" value={doctor.designation === doctor.specialty ? "" : doctor.designation} />
          <AppointmentDetailField label="Qualifications" value={doctor.qualifications} />
        </Card>
        <Card style={styles.card}>
          <SectionLabel>Appointment details</SectionLabel>
          <AppointmentDetailField label="Visit type" value={visitType} />
          <AppointmentDetailField label="Date" value={draft.dateLabel} />
          <AppointmentDetailField label="Time slot" value={draft.timeLabel} />
          {clinic ? <ClinicAddress name={doctor.hospital} address={doctor.clinicAddress} /> : (
            <>
              <AppointmentDetailField label="Consultation length" value={`${durationMinutes} min`} />
              <AppointmentDetailField label="First 5 minutes" value={formatAmount(price.baseFee)} />
              {durationMinutes > 5 && <AppointmentDetailField label={`Additional ${durationMinutes - 5} minutes`} value={formatAmount(price.additionalFee)} />}
            </>
          )}
          <AppointmentDetailField label={clinic ? "Consultation fee" : "Due at booking"} value={amount} />
        </Card>
        {!!selectionError && <Text style={styles.error} accessibilityRole="alert">{selectionError}</Text>}
        <PrimaryButton label="Continue to payment" onPress={patient && !selectionError ? () => setShowPayment(true) : undefined}
          style={(!patient || !!selectionError) && styles.disabled} />
      </Screen>
    );
  }

  const paymentLabel = working ? "Confirming your appointment…" : payment ? "Retry booking"
    : fee === 0 ? "Confirm free appointment" : method === "cash" ? "Record demo cash payment" : `Pay ${amount} in demo`;

  return (
    <Screen key="payment">
      <PageHeader title="Appointments" onBack={goBack} />
      <CareFlowBanner title="Payment" subtitle={`${doctor.name} · ${visitType}`} icon="credit-card-outline" />
      <Card style={[styles.card, styles.paymentSummary]}>
        <Text style={styles.detail}>{clinic ? "Consultation fee" : "Due at booking"}</Text>
        <Text style={styles.amount}>{amount}</Text>
        <Text style={styles.value}>{doctor.name} · {visitType}</Text>
        <Text style={styles.detail}>{visitTime}</Text>
        {clinic && <ClinicAddress name={doctor.hospital} address={doctor.clinicAddress} />}
      </Card>
      <View style={styles.demoNotice}>
        <MaterialCommunityIcons name="information-outline" size={21} color={colors.primary} />
        <Text style={styles.detail}>{fee === 0 ? "This appointment is free." : "Razorpay demo. You can try checkout without entering payment details. No money will be charged."}</Text>
      </View>
      {fee > 0 && (
        <Card style={styles.card}>
          <SectionLabel>Choose a payment method</SectionLabel>
          {demoPaymentMethods(mode).map((option) => (
            <Pressable key={option.id} accessibilityRole="radio"
              accessibilityState={{ checked: method === option.id, disabled: payment !== null }}
              disabled={payment !== null} onPress={() => { setMethod(option.id); setPaymentError(""); }}
              style={[styles.method, method === option.id && styles.methodSelected]}>
              <MaterialCommunityIcons name={option.icon} size={22} color={colors.primary} />
              <View style={styles.methodCopy}>
                <Text style={styles.value}>{option.label}</Text>
                <Text style={styles.detail}>{option.description}</Text>
              </View>
              <MaterialCommunityIcons name={method === option.id ? "radiobox-marked" : "radiobox-blank"} size={22} color={colors.primary} />
            </Pressable>
          ))}
          {method === "cash" && <Text style={styles.detail}>Continuing records a simulated cash payment for this clinic visit.</Text>}
        </Card>
      )}
      {!working && !!selectionError && <Text style={styles.error} accessibilityRole="alert">{selectionError}</Text>}
      {!selectionError && !!paymentError && <Text style={styles.error} accessibilityRole="alert">{paymentError}</Text>}
      {!selectionError && booking.isError && (
        <Text style={styles.error} accessibilityRole="alert">{fee > 0 ? "Your demo payment is complete. " : ""}We couldn’t confirm the booking. {getErrorMessage(booking.error)}</Text>
      )}
      <PrimaryButton label={paymentLabel} onPress={canSubmit ? submit : undefined} style={!canSubmit && styles.disabled} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, marginBottom: 12 },
  paymentSummary: { backgroundColor: colors.primaryLight },
  amount: { fontSize: 34, color: colors.primaryDark, fontWeight: "800" },
  demoNotice: { flexDirection: "row", alignItems: "flex-start", gap: 8, paddingHorizontal: 4, marginBottom: 14 },
  methodCopy: { flex: 1, gap: 2 },
  detail: { color: colors.textMuted, fontSize: 14, flexShrink: 1 },
  value: { color: colors.text, fontSize: 15, fontWeight: "700", flexShrink: 1 },
  method: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 10 },
  methodSelected: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  success: { color: colors.success, fontSize: 19, fontWeight: "800" },
  error: { color: colors.danger, marginBottom: 12 },
  disabled: { opacity: 0.55 },
});
