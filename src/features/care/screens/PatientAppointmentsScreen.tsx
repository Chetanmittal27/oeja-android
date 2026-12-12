import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useOpenRoute } from "@/app/navigation/useOpenRoute";
import { Chip } from "@/components/kit/Parts";
import { Card, DataState, PageHeader, PrimaryButton, Screen, SectionLabel } from "@/components/ui";
import { CareFlowBanner } from "@/components/ui/CareFlowBanner";
import { showValidationFeedback } from "@/services/alerts/appAlert";
import { useBookingDoctors, useDashAppointments, useDoctorAvailability } from "@/features/home/hooks/homeHooks";
import type { AppointmentDuration, BookingDoctor, ConsultMode } from "@/features/home/services/patientDashboardService";
import { SpecialtySearch } from "../components/SpecialtySearch";
import { ClinicAddress } from "../components/ClinicAddress";
import { AppointmentCheckout, type AppointmentDraft } from "../components/AppointmentCheckout";
import { colors } from "@/theme/colors";
import { displayDate, formatAmount, formatTime, visitTypeLabel } from "../services/appointmentReceipt";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "Mon, 08 Dec" for the date chips. */
const shortDay = (day: string, date: string) => `${day.slice(0, 3)}, ${date.slice(8, 10)} ${MONTHS[Number(date.slice(5, 7)) - 1] ?? ""}`;
/** "Monday, 7 Dec 2026" for the selected day. */
const longDay = (day: string, date: string) => `${day}, ${Number(date.slice(8, 10))} ${MONTHS[Number(date.slice(5, 7)) - 1] ?? ""} ${date.slice(0, 4)}`;
const summary = (d: BookingDoctor) => [
  d.qualifications,
  d.experienceYears === null ? "" : `${d.experienceYears} yr${d.experienceYears === 1 ? "" : "s"} exp`,
  d.reviews > 0 ? `★ ${d.rating.toFixed(1)} (${d.reviews})` : "No ratings yet",
].filter(Boolean).join(" · ");
const formatFee = (fee: number | null) => fee === null ? "" : `Consultation fee ₹${fee.toLocaleString("en-IN")}`;

const initials = (name: string) => name.replace(/^dr\.?\s+/i, "").split(/\s+/).slice(0, 2).map((word) => word[0]).join("");

export function PatientAppointmentsScreen() {
  const open = useOpenRoute();
  const appointments = useDashAppointments();

  return (
    <Screen>
      <PageHeader title="Appointments" />
      <CareFlowBanner title="My appointments" subtitle="View visit details and payment receipts" icon="calendar-outline" />
      <PrimaryButton label="Book Appointment" icon="calendar-plus" onPress={() => open("BookAppointment")} />
      <DataState loading={appointments.isLoading} error={appointments.isError} empty={!appointments.data?.length} emptyMessage="You have no appointments." onRetry={() => appointments.refetch()}>
        {appointments.data?.map((appointment) => (
          <Pressable
            key={appointment.id}
            accessibilityRole="button"
            accessibilityHint="Opens appointment details"
            onPress={() => open("PatientAppointmentDetail", { appointmentId: appointment.id })}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <Card style={styles.card}>
              <View style={styles.headingRow}>
                <Text style={styles.heading}>{appointment.doctorName}</Text>
                <View style={styles.appointmentStatus}>
                  {!!appointment.status && <Text style={styles.status}>{appointment.status}</Text>}
                  <MaterialCommunityIcons name="chevron-right" size={22} color={colors.primary} />
                </View>
              </View>
              <View style={styles.visitTime}>
                <MaterialCommunityIcons name="calendar-clock" color={colors.primary} size={18} />
                <Text style={styles.visitTimeText}>{[displayDate(appointment.date), formatTime(appointment.timeSlot), appointment.mode !== "Offline" && appointment.durationMinutes ? `${appointment.durationMinutes} min` : ""].filter(Boolean).join(" · ")}</Text>
              </View>
              {[appointment.detail, visitTypeLabel(appointment.mode), appointment.mode === "Offline" ? `Address: ${appointment.clinicAddress || "Unavailable"}` : "", formatFee(appointment.fee), appointment.mode === "Online" && appointment.status === "Accepted" && appointment.meetingLink ? "Zoom ready" : ""]
                .filter(Boolean).map((line, index) => <Text key={index} style={styles.detail}>{line}</Text>)}
            </Card>
          </Pressable>
        ))}
      </DataState>
    </Screen>
  );
}

export function BookAppointmentScreen() {
  const doctors = useBookingDoctors();
  const [category, setCategory] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [mode, setMode] = useState<ConsultMode | "">("");
  const [onlineDuration, setOnlineDuration] = useState<AppointmentDuration>(5);
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [draft, setDraft] = useState<AppointmentDraft | null>(null);
  const doctor = doctors.data?.find((item) => item.id === doctorId);
  const availability = useDoctorAvailability(doctorId);
  const day = availability.data?.days.find((d) => d.date === date);
  const modes = availability.data?.modes ?? doctor?.modes ?? [];
  const pricingOptions = availability.data?.pricingOptions ?? [];
  // Use the API's base pricing option for clinic visits.
  const duration = mode === "Offline" ? 5 : onlineDuration;
  const price = pricingOptions.find((option) => option.durationMinutes === duration);
  const slotAvailable = !!day?.slots.includes(timeSlot) && !day.bookedSlots.includes(timeSlot);

  const groups = useMemo(() => {
    const byCategory = new Map<string, BookingDoctor[]>();
    for (const item of doctors.data ?? []) {
      const name = item.specialty || "General";
      const group = byCategory.get(name);
      if (group) group.push(item);
      else byCategory.set(name, [item]);
    }
    return [...byCategory.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [doctors.data]);
  const visibleGroups = category ? groups.filter(([name]) => name === category) : groups;

  const pickDoctor = (item: BookingDoctor) => {
    setDoctorId(item.id);
    setMode(item.modes.length === 1 ? item.modes[0] : "");
    setOnlineDuration(5);
    setDate("");
    setTimeSlot("");
  };

  const pickCategory = (name: string) => {
    setCategory(name);
    setDoctorId("");
    setMode("");
    setDate("");
    setTimeSlot("");
  };

  const reviewAppointment = () => {
    const title = "Check appointment details";
    if (!doctor) return;
    if (availability.isLoading) {
      showValidationFeedback(["Wait for the doctor's available times to load, then try again."], title);
      return;
    }
    if (availability.isError) {
      showValidationFeedback(["Tap Try again to reload the doctor's schedule."], title);
      return;
    }
    const missing = [
      !mode || !modes.includes(mode) ? "Choose an appointment type." : "",
      !day ? "Choose an available date." : !slotAvailable ? "Choose an available time slot." : "",
      mode && !price ? "The consultation fee is unavailable. Try another doctor." : "",
    ];
    if (showValidationFeedback(missing, title) || !price || !day || !mode) return;
    setDraft({
      doctor,
      price,
      mode,
      date: day.date,
      dateLabel: longDay(day.day, day.date),
      timeSlot,
      timeLabel: formatTime(timeSlot),
    });
  };

  if (draft) {
    const selectionError = doctors.isError || availability.isError
      ? "We couldn’t verify this appointment. Go back and try again."
      : !doctor || !modes.includes(draft.mode) || !slotAvailable
        ? "This slot is no longer available. Go back and choose another slot."
        : !price || price.baseFee !== draft.price.baseFee || price.additionalFee !== draft.price.additionalFee
          ? "The appointment price changed. Go back to review the updated price."
          : "";
    return <AppointmentCheckout draft={draft} selectionError={selectionError} onEdit={() => setDraft(null)} />;
  }

  const renderDetails = (doctor: BookingDoctor) => (
    <View style={styles.details}>
      {[doctor.designation || doctor.specialty, doctor.qualifications && `Qualifications: ${doctor.qualifications}`,
        doctor.experienceYears !== null && `Experience: ${doctor.experienceYears} years`,
        doctor.reviews > 0 ? `Rating: ★ ${doctor.rating.toFixed(1)} from ${doctor.reviews} reviews` : "Rating: no reviews yet",
        doctor.bio].filter(Boolean)
        .map((line, index) => <Text key={index} style={styles.detail}>{line}</Text>)}

      {(doctor.clinicAddress || modes.includes("Offline")) && (
        <ClinicAddress name={doctor.hospital} address={doctor.clinicAddress} />
      )}

      <SectionLabel>Appointment type</SectionLabel>
      <View style={styles.chips}>
        {modes.map((m) => <Chip key={m} label={m === "Online" ? "Online consultation" : "Visit clinic"} selected={mode === m} onPress={() => setMode(m)} />)}
      </View>

      {mode === "Online" && !!pricingOptions.length && (
        <>
          <SectionLabel>Consultation length</SectionLabel>
          <View style={styles.chips}>
            {pricingOptions.map((option) => (
              <Chip key={option.durationMinutes} label={`${option.durationMinutes} min · ${formatAmount(option.totalFee)}`}
                selected={onlineDuration === option.durationMinutes} onPress={() => setOnlineDuration(option.durationMinutes)} />
            ))}
          </View>
          {price && <Text style={styles.detail}>
            {formatAmount(price.baseFee)} for the first 5 min
            {price.durationMinutes > 5 ? ` + ${formatAmount(price.additionalFee)} for ${price.durationMinutes - 5} extra min` : ""}
          </Text>}
        </>
      )}

      <SectionLabel>Available dates</SectionLabel>
      <DataState loading={availability.isLoading} error={availability.isError} empty={!availability.data?.days.length}
        emptyMessage="This doctor has no slots in the next 7 days." onRetry={() => availability.refetch()}>
        <View style={styles.chips}>
          {availability.data?.days.map((d) => (
            <Chip key={d.date} label={shortDay(d.day, d.date)} selected={date === d.date}
              onPress={() => { setDate(d.date); setTimeSlot(""); }} />
          ))}
        </View>
        {day && <Text style={styles.heading}>{longDay(day.day, day.date)}</Text>}
        {day && <Text style={styles.detail}>Working hours {formatTime(day.startTime)} – {formatTime(day.endTime)} · same slots for online and clinic visits</Text>}
        {day && <SectionLabel>Time slots</SectionLabel>}
        {day && (
          <View style={styles.chips}>
            {day.slots.map((time) => {
              const taken = day.bookedSlots.includes(time);
              return <Chip key={time} label={taken ? `${formatTime(time)} · Booked` : formatTime(time)} selected={timeSlot === time} disabled={taken} onPress={() => setTimeSlot(time)} />;
            })}
          </View>
        )}
        {day && !day.slots.some((t) => !day.bookedSlots.includes(t)) && <Text style={styles.detail}>All slots on this day are booked. Please pick another day.</Text>}
      </DataState>

      {availability.isSuccess && !pricingOptions.length && <Text style={styles.error}>Consultation pricing is unavailable for this schedule.</Text>}
      {day && timeSlot && mode ? (
        <View style={styles.selectedSummary}>
          <MaterialCommunityIcons name="calendar-check-outline" color={colors.primary} size={19} />
          <Text style={styles.visitTimeText}>{visitTypeLabel(mode)} · {formatTime(timeSlot)}
            {mode === "Online" && ` · ${duration} min`}
            {price && ` · ${formatAmount(price.totalFee)}`}
          </Text>
        </View>
      ) : null}
      <PrimaryButton label="Review appointment" onPress={reviewAppointment} />
    </View>
  );

  return (
    <Screen>
      <PageHeader title="Appointments" />
      <CareFlowBanner title="Book appointment" subtitle="Find a doctor and choose a time that works for you" icon="calendar-plus" />
      <Card style={styles.card}>
        <SpecialtySearch specialties={groups.map(([name]) => name)} selected={category} onSelect={pickCategory}
          disabled={doctors.isLoading || doctors.isError || !groups.length} />
      </Card>
      <DataState loading={doctors.isLoading} error={doctors.isError} empty={!doctors.data?.length} emptyMessage="No verified doctors are listed." onRetry={() => doctors.refetch()}>
        {visibleGroups.map(([name, groupDoctors]) => (
          <Card key={name} style={styles.card}>
            <SectionLabel>{name}</SectionLabel>
            {groupDoctors.map((item) => (
              <View key={item.id} style={styles.doctorGroup}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: doctorId === item.id }}
                  onPress={() => pickDoctor(item)} style={[styles.doctorRow, doctorId === item.id && styles.doctorRowOn]}>
                  <View style={styles.doctorAvatar}><Text style={styles.avatarText}>{initials(item.name)}</Text></View>
                  <View style={styles.doctorCopy}>
                    <Text style={styles.doctorName}>{item.name}</Text>
                    <Text style={styles.detail}>{summary(item)}</Text>
                    {!!item.hospital && <Text style={styles.detail}>{item.hospital}</Text>}
                  </View>
                  <View style={styles.doctorAction}>
                    <Text style={styles.fee}>{item.fee === null ? "" : `${formatAmount(item.fee)} / 5 min`}</Text>
                    <MaterialCommunityIcons name={doctorId === item.id ? "chevron-up" : "chevron-down"} size={18} color={colors.primary} />
                  </View>
                </Pressable>
                {doctorId === item.id && renderDetails(item)}
              </View>
            ))}
          </Card>
        ))}
      </DataState>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, gap: 10, marginTop: 12 },
  headingRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  heading: { fontSize: 17, fontWeight: "800", color: colors.text, flexShrink: 1 },
  detail: { color: colors.textMuted, fontSize: 14 },
  appointmentStatus: { flexDirection: "row", alignItems: "center", gap: 4 },
  pressed: { opacity: 0.8 },
  status: { color: colors.primaryDark, backgroundColor: colors.primaryLight, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, fontSize: 12, fontWeight: "700" },
  visitTime: { flexDirection: "row", alignItems: "center", gap: 7, borderTopWidth: 1, borderColor: colors.line, paddingTop: 8 },
  visitTimeText: { color: colors.primaryDark, fontSize: 14, fontWeight: "700", flexShrink: 1 },
  selectedSummary: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, backgroundColor: colors.primaryLight, borderRadius: 10 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  details: { gap: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.inputBg, padding: 12 },
  doctorGroup: { gap: 10 },
  doctorCopy: { flex: 1, gap: 3 },
  doctorAction: { alignItems: "flex-end", gap: 4 },
  doctorAvatar: { width: 38, height: 38, borderRadius: 12, justifyContent: "center", alignItems: "center", backgroundColor: colors.primaryLight },
  avatarText: { color: colors.primaryDark, fontSize: 13, fontWeight: "800" },
  doctorRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  doctorRowOn: { borderColor: colors.primary, backgroundColor: colors.inputBg },
  doctorName: { fontSize: 15, fontWeight: "700", color: colors.text },
  fee: { color: colors.primary, fontWeight: "800", fontSize: 15 },
  error: { color: colors.danger },
});
