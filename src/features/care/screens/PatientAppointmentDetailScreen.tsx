import { useState } from "react";
import { StackActions, useNavigation, useRoute, type RouteProp } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { StyleSheet, Text } from "react-native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useDashAppointments, usePatientScope } from "@/features/home/hooks/homeHooks";
import { useFullProfile } from "@/features/profile/hooks/profileHooks";
import { colors } from "@/theme/colors";
import { AppointmentDetailField } from "../components/AppointmentDetailField";
import { AppointmentReceiptButton } from "../components/AppointmentReceiptButton";
import { formatAmount, loadAppointmentPayment, receiptAppointment, receiptQueryKey } from "../services/appointmentReceipt";
import { openZoom } from "../services/zoomLink";
import { paymentMethodLabel } from "../services/demoRazorpay";

export function PatientAppointmentDetailScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "PatientAppointmentDetail">>();
  const navigation = useNavigation();
  const { uid, enabled } = usePatientScope();
  const accountName = useAuthStore((state) => state.user?.name ?? "");
  const [joinError, setJoinError] = useState("");
  const appointments = useDashAppointments();
  const profile = useFullProfile();
  const appointment = appointments.data?.find((item) => item.id === params?.appointmentId);
  const id = appointment?.id ?? "";
  const receipt = useQuery({
    queryKey: receiptQueryKey(uid, id),
    queryFn: () => loadAppointmentPayment(uid, id),
    enabled: enabled && !!id,
    staleTime: Infinity,
  });

  const patient = profile.data;
  const details = appointment ? receiptAppointment(appointment, patient?.name || accountName) : null;
  const fee = appointment?.durationMinutes ? appointment.fee : receipt.data?.amount ?? appointment?.fee;
  return (
    <Screen>
      <PageHeader title="Appointment details" onBack={() => navigation.canGoBack() ? navigation.goBack() : navigation.dispatch(StackActions.popTo("PatientAppointments"))} />
      <DataState loading={appointments.isLoading} error={!appointment && appointments.isError}
        empty={!appointment} emptyMessage="This appointment could not be found." onRetry={() => appointments.refetch()}>
        {appointment && details && (
          <>
            <Card style={styles.card}>
              <SectionLabel>Visit</SectionLabel>
              <AppointmentDetailField label="Reference" value={appointment.id} />
              <AppointmentDetailField label="Status" value={appointment.status} />
              <AppointmentDetailField label="Date" value={details.date} />
              <AppointmentDetailField label="Time slot" value={details.time} />
              <AppointmentDetailField label="Consultation length" value={appointment.durationMinutes ? `${appointment.durationMinutes} min` : ""} />
              <AppointmentDetailField label="Visit type" value={details.visitType} />
              <AppointmentDetailField label="Clinic" value={details.clinic} />
              <AppointmentDetailField label="Address" value={details.address} />
              <AppointmentDetailField label="Consultation fee" value={fee == null ? "" : formatAmount(fee)} />
            </Card>

            {appointment.mode === "Online" && ["Scheduled", "Accepted"].includes(appointment.status) && (
              <Card style={styles.card}>
                <SectionLabel>Video consultation</SectionLabel>
                {appointment.status === "Accepted" && appointment.meetingLink ? (
                  <PrimaryButton label="Join Zoom" icon="video-outline" onPress={() => {
                    setJoinError("");
                    void openZoom(appointment.meetingLink).catch(() => setJoinError("Couldn’t open Zoom. Please try again."));
                  }} />
                ) : (
                  <Text style={styles.detail}>{appointment.status === "Scheduled"
                    ? "Your Zoom link will appear when the doctor accepts this appointment."
                    : "The doctor needs to prepare the Zoom link for this appointment."}</Text>
                )}
                {!!joinError && <Text accessibilityRole="alert" style={styles.detail}>{joinError}</Text>}
              </Card>
            )}

            <Card style={styles.card}>
              <SectionLabel>Doctor</SectionLabel>
              <AppointmentDetailField label="Name" value={details.doctorName} />
              <AppointmentDetailField label="Specialty" value={details.specialty} />
              <AppointmentDetailField label="Designation" value={appointment.designation === details.specialty ? "" : appointment.designation} />
              <AppointmentDetailField label="Qualifications" value={appointment.qualifications} />
            </Card>

            <Card style={styles.card}>
              <SectionLabel>Patient</SectionLabel>
              <AppointmentDetailField label="Name" value={details.patientName} />
              <AppointmentDetailField label="Patient ID" value={patient?.oejaId ?? ""} />
              <AppointmentDetailField label="Phone" value={patient?.phone ?? ""} />
              <AppointmentDetailField label="Email" value={patient?.email ?? ""} />
              {profile.isError && !patient && <Text style={styles.detail}>Patient contact details are unavailable.</Text>}
            </Card>

            <Card style={styles.card}>
              <SectionLabel>Payment receipt</SectionLabel>
              <DataState loading={receipt.isLoading} error={receipt.isError} onRetry={() => receipt.refetch()}>
                {receipt.data ? (
                  <>
                    <AppointmentDetailField label="Payment method" value={paymentMethodLabel(receipt.data.method)} />
                    <Text style={styles.detail}>{receipt.data.method === "free" ? "This appointment did not require payment." : "Demo payment recorded. No money was charged."}</Text>
                    <AppointmentReceiptButton appointment={details} payment={receipt.data} />
                  </>
                ) : (
                  <Text style={styles.detail}>There’s no demo payment receipt available for this appointment.</Text>
                )}
              </DataState>
            </Card>
          </>
        )}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, marginBottom: 12 },
  detail: { color: colors.textMuted, fontSize: 14 },
});
