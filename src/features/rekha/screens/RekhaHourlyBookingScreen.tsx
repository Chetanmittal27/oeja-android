import { useState } from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Chip } from "@/components/kit/Parts";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useRekhaHospitals, useRekhaPatients } from "@/features/rekha/hooks/rekhaHooks";
import { rekhaService, rupees } from "@/features/rekha/services/rekhaService";
import type { RekhaHourlyBooking, RekhaHourlyQuote, RekhaServiceType } from "@/features/rekha/types/rekhaTypes";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";

const services = [["hospital_visit", "Hospital visit"], ["report_pickup", "Report collection and drop"], ["park_walk", "Park walk"]] as const;
const travelModes = [["cab", "Cab"], ["auto", "Auto"], ["ambulance", "Ambulance"], ["own_vehicle", "Own vehicle"]] as const;

function Field({ label, ...props }: TextInputProps & { label: string }) {
  return <TextInput {...props} accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.placeholder} style={styles.input} />;
}

export function RekhaHourlyBookingScreen() {
  const open = useOpenRoute();
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const patients = useRekhaPatients();
  const hospitals = useRekhaHospitals();
  const [patient, setPatient] = useState("");
  const [serviceType, setServiceType] = useState<RekhaServiceType>("hospital_visit");
  const [hospitalId, setHospital] = useState("");
  const [hospitalSearch, setHospitalSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [bookingMode, setBookingMode] = useState<RekhaHourlyBooking["bookingMode"]>("scheduled");
  const [date, setDate] = useState("");
  const [slotStart, setTime] = useState("");
  const [hours, setHours] = useState("");
  const [worker, setWorker] = useState("");
  const [pickup, setPickup] = useState("");
  const [drop, setDrop] = useState("");
  const [travel, setTravel] = useState<RekhaHourlyBooking["preferredTravelMode"]>("");
  const [authorization, setAuthorization] = useState("");
  const [signedUrl, setSignedUrl] = useState("");
  const [idUrl, setIdUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const selectedPatient = patient || (patients.data?.length === 1 ? patients.data[0]?.id : "");
  const hospital = hospitals.data?.find((item) => item.id === hospitalId);
  const workers = useQuery({ queryKey: ["rekha", uid, "workers", serviceType], queryFn: () => rekhaService.workers(serviceType), enabled });
  const iso = /^\d{2}-\d{2}-\d{4}$/.test(date) ? date.split("-").reverse().join("-") : "";
  const timestamp = new Date(`${iso}T${slotStart}:00+05:30`);
  const validDate = !!iso && Number.isFinite(timestamp.getTime()) && new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso;
  const validTime = /^([01]\d|2[0-3]):[0-5]\d$/.test(slotStart);
  const expectedHours = Number(hours);
  const quote: RekhaHourlyQuote = { date: iso, slotStart, expectedHours, serviceType, offsetMinutes: 330 };
  const estimate = useQuery({
    queryKey: ["rekha", uid, "hourly-estimate", quote],
    queryFn: () => rekhaService.estimateHourly(quote),
    enabled: enabled && validDate && validTime && expectedHours >= 1 && expectedHours <= 24,
    retry: false,
  });
  const reserve = useMutation({
    mutationFn: rekhaService.createHourly,
    onSuccess: async (result) => {
      await Promise.all([qc.invalidateQueries({ queryKey: ["rekha", uid] }), qc.invalidateQueries({ queryKey: ["patient", uid, "rekha"] })]);
      open("RekhaPayment", { bookingId: result.id });
    },
  });

  function book() {
    setError("");
    if (!selectedPatient || !validDate || !validTime || !estimate.data) return setError("Choose an authorized patient and enter a valid date, time, and duration.");
    if (serviceType === "hospital_visit" && !hospital) return setError("Choose a hospital.");
    if (serviceType === "report_pickup" && !authorization.trim() && !signedUrl.trim()) return setError("Provide a signed authorization note or link.");
    if (serviceType === "report_pickup" && [signedUrl, idUrl].some((item) => item.trim() && !/^https:\/\//i.test(item.trim()))) return setError("Use HTTPS document links.");
    reserve.mutate({
      ...quote, patientId: selectedPatient, ...(hospital ? { hospitalId, department: department || undefined } : {}),
      bookingMode, selectedHelperId: worker || undefined, preferredTravelMode: travel,
      ...(pickup.trim() ? { pickupAddress: { text: pickup.trim() } } : {}),
      ...(drop.trim() ? { dropAddress: { text: drop.trim() } } : {}),
      ...(serviceType === "report_pickup" ? { reportAuthorization: { signedAuthNote: authorization.trim(), signedAuthUrl: signedUrl.trim(), idDocUrl: idUrl.trim() } } : {}),
      notes: notes.trim(),
    });
  }

  return (
    <Screen>
      <PageHeader title="Book Rekha by the hour" />
      <DataState loading={patients.isLoading} error={patients.isError} empty={!patients.data?.length} emptyMessage="No patients are available for booking." onRetry={() => patients.refetch()}>
        <Card style={styles.card}>
          <SectionLabel>Patient</SectionLabel>
          <View style={styles.row}>{patients.data?.map((item) => <Chip key={item.id} label={item.name} selected={selectedPatient === item.id} onPress={() => setPatient(item.id)} />)}</View>
          <SectionLabel>Service</SectionLabel>
          <View style={styles.row}>{services.map(([value, label]) => <Chip key={value} label={label} selected={serviceType === value} onPress={() => { setServiceType(value); setWorker(""); setHospital(""); setDepartment(""); }} />)}</View>
          {serviceType === "hospital_visit" && (
            <DataState loading={hospitals.isLoading} error={hospitals.isError} empty={!hospitals.data?.length} emptyMessage="No hospitals are available." onRetry={() => hospitals.refetch()}>
              <Field label="Search hospitals" value={hospitalSearch} onChangeText={setHospitalSearch} />
              <View style={styles.row}>{(hospitals.data ?? []).filter((item) => `${item.name} ${item.city}`.toLowerCase().includes(hospitalSearch.trim().toLowerCase())).map((item) => (
                <Chip key={item.id} label={item.name} selected={hospitalId === item.id} onPress={() => { setHospital(item.id); setDepartment(""); }} />
              ))}</View>
              {hospital && <View style={styles.row}>{hospital.departments.map((item) => <Chip key={item} label={item} selected={department === item} onPress={() => setDepartment(item)} />)}</View>}
            </DataState>
          )}
          <SectionLabel>Visit timing (IST)</SectionLabel>
          <View style={styles.row}>
            <Chip label="Scheduled" selected={bookingMode === "scheduled"} onPress={() => setBookingMode("scheduled")} />
            <Chip label="Instant" selected={bookingMode === "instant"} onPress={() => setBookingMode("instant")} />
          </View>
          <Field label="Date (DD-MM-YYYY)" value={date} onChangeText={(value) => {
            const digits = value.replace(/\D/g, "").slice(0, 8);
            setDate([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("-"));
          }} keyboardType="number-pad" />
          <Field label="Time (HH:MM)" value={slotStart} onChangeText={(value) => {
            const digits = value.replace(/\D/g, "").slice(0, 4);
            setTime([digits.slice(0, 2), digits.slice(2)].filter(Boolean).join(":"));
          }} keyboardType="number-pad" />
          <Field label="Expected hours (1–24)" value={hours} onChangeText={setHours} keyboardType="decimal-pad" maxLength={5} />
          <SectionLabel>Worker preference</SectionLabel>
          <DataState loading={workers.isLoading} error={workers.isError} onRetry={() => workers.refetch()}>
            <View style={styles.row}>
              <Chip label="No preference" selected={!worker} onPress={() => setWorker("")} />
              {workers.data?.map((item) => <Chip key={item.id} label={item.name} selected={worker === item.id} onPress={() => setWorker(item.id)} />)}
            </View>
          </DataState>
          <Field label="Pickup address (optional)" value={pickup} onChangeText={setPickup} maxLength={300} />
          <Field label="Drop address (optional)" value={drop} onChangeText={setDrop} maxLength={300} />
          <View style={styles.row}>{travelModes.map(([value, label]) => <Chip key={value} label={label} selected={travel === value} onPress={() => setTravel(travel === value ? "" : value)} />)}</View>
          {serviceType === "report_pickup" && (
            <>
              <Field label="Signed authorization note" value={authorization} onChangeText={setAuthorization} maxLength={500} multiline />
              <Field label="Signed authorization link" value={signedUrl} onChangeText={setSignedUrl} maxLength={500} autoCapitalize="none" />
              <Field label="ID document link" value={idUrl} onChangeText={setIdUrl} maxLength={500} autoCapitalize="none" />
            </>
          )}
          <Field label="Visit notes (optional)" value={notes} onChangeText={setNotes} maxLength={1000} multiline />
          {estimate.data && <Text style={styles.text}>Upfront {rupees(estimate.data.upfrontTotalPaise)} · Estimated total {rupees(estimate.data.estimatedFullTotalPaise)}</Text>}
          {estimate.isError && <Text style={styles.error}>{getErrorMessage(estimate.error)}</Text>}
          <Text style={styles.text}>The app can reserve a booking. Online checkout is currently unavailable.</Text>
          <PrimaryButton label={reserve.isPending ? "Reserving…" : "Reserve booking"} onPress={reserve.isPending ? undefined : book} />
          {error || reserve.isError ? <Text style={styles.error} accessibilityRole="alert">{error || getErrorMessage(reserve.error)}</Text> : null}
        </Card>
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 14, gap: 10 }, row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  text: { color: colors.textMuted, fontSize: 14 }, error: { color: colors.danger },
  input: { borderColor: colors.border, borderWidth: 1, borderRadius: 12, padding: 10, backgroundColor: colors.inputBg, color: colors.text },
});
