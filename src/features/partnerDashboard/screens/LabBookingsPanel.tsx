import React, { useRef, useState } from "react";
import { Alert, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { FilterPills, formatDateTime, GlassCard, PageTitle, portalStyles, Segmented } from "@/components/portal/PortalUi";
import { pickRegistrationDocument } from "@/features/registration/utils/documentPicker";
import { getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { PartnerButton, PartnerInput } from "../components/PartnerFormFields";
import type { PortalConfig } from "../config/partnerPortal";
import type { PartnerWrite } from "../hooks/usePartnerOperations";
import { labService, type LabBooking, type LabBookingInput, type LabOperations } from "../services/labService";
import { isValidTime } from "../services/partnerService";
import { RequestDetailsCard } from "./PartnerRequestsPanel";

const COLLECTIONS: { key: LabBookingInput["collectionMode"]; label: string }[] = [
  { key: "walk-in", label: "Walk-in" }, { key: "home", label: "Home collection" },
];
const IST = "Asia/Kolkata";

export function LabBookingCard({ booking, config, saving, run }: {
  booking: LabBooking; config: PortalConfig; saving: boolean; run: PartnerWrite;
}) {
  const [picking, setPicking] = useState(false);
  const { _id, status } = booking;
  const upload = async () => {
    setPicking(true);
    try {
      const result = await pickRegistrationDocument();
      if (result.status === "error") Alert.alert("Couldn't select report", result.message);
      if (result.status === "picked") await run(() => labService.uploadReport(_id, result.file));
    } finally {
      setPicking(false);
    }
  };
  const advance = () => {
    if (status === "new") void run(() => labService.updateStatus(_id, "accepted"));
    if (status === "accepted") void run(() => labService.updateStatus(_id, "progress"));
    if (status === "progress") void upload();
  };
  const openReport = async () => {
    try {
      await Linking.openURL(await labService.getReportUrl(_id));
    } catch (error) {
      Alert.alert("Couldn't open report", getErrorMessage(error));
    }
  };
  const scheduled = formatDateTime(booking.scheduledAt, IST);

  return (
    <View style={styles.form}>
      <RequestDetailsCard config={config} disabled={saving || picking} onAdvance={advance}
        onDecline={() => Alert.alert("Decline booking?", "This closes the booking.", [
          { text: "Cancel", style: "cancel" },
          { text: "Decline", style: "destructive", onPress: () => void run(() => labService.updateStatus(_id, "declined")) },
        ])}
        item={{
          id: _id, title: booking.testName, subtitle: booking.reference, status,
          time: scheduled ? `${scheduled} IST` : "",
          meta: booking.collectionMode === "home" ? `Home collection\n${booking.collectionAddress ?? ""}` : "Walk-in",
        }}
      />
      {booking.report && <PartnerButton label="View report" secondary onPress={() => void openReport()} />}
    </View>
  );
}

function collectionTimestamp(date: string, time: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !isValidTime(time)) return undefined;
  const midnight = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(midnight.getTime()) || midnight.toISOString().slice(0, 10) !== date) return undefined;
  return new Date(`${date}T${time}:00+05:30`).toISOString();
}

function RecordLabBooking({ tests, saving, run, close }: {
  tests: string[]; saving: boolean; run: PartnerWrite; close: () => void;
}) {
  const [reference, setReference] = useState("");
  const [testName, setTestName] = useState("");
  const [collection, setCollection] = useState<LabBookingInput["collectionMode"]>("walk-in");
  const [address, setAddress] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const attempt = useRef<{ key: string; draft: string } | undefined>(undefined);

  const submit = async () => {
    const scheduledAt = collectionTimestamp(date.trim(), time.trim());
    if (!reference.trim() || !tests.includes(testName) || !scheduledAt || (collection === "home" && !address.trim())) {
      Alert.alert("Check the booking", "Enter a reference, an offered test, a valid date and time, and an address for home collection.");
      return;
    }
    const input = {
      reference: reference.trim(), testName, collectionMode: collection, scheduledAt,
      collectionAddress: collection === "home" ? address.trim() : undefined,
    };
    const draft = JSON.stringify(input);
    if (attempt.current?.draft !== draft) {
      attempt.current = { draft, key: `lab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}` };
    }
    const requestKey = attempt.current.key;
    if (await run(() => labService.createBooking({ ...input, requestKey }))) close();
  };

  return (
    <GlassCard>
      <View style={styles.form}>
        <Text style={styles.title}>Record a booking</Text>
        <PartnerInput label="Booking reference" value={reference} onChangeText={setReference} maxLength={120} editable={!saving} />
        <Text style={styles.title}>Test</Text>
        <FilterPills value={testName} onChange={(value) => { if (!saving) setTestName(value); }}
          options={tests.map((test) => ({ value: test, label: test }))} />
        <Segmented options={COLLECTIONS} value={collection} onChange={(value) => { if (!saving) setCollection(value); }} />
        {collection === "home" && <PartnerInput label="Collection address" value={address} onChangeText={setAddress}
          maxLength={300} editable={!saving} multiline />}
        <PartnerInput label="Collection date (YYYY-MM-DD)" value={date} onChangeText={setDate}
          maxLength={10} editable={!saving} />
        <PartnerInput label="Collection time (HH:MM IST)" value={time} onChangeText={setTime}
          maxLength={5} editable={!saving} />
        <PartnerButton label="Save booking" onPress={() => void submit()} disabled={saving} />
        <PartnerButton label="Cancel" onPress={close} secondary disabled={saving} />
      </View>
    </GlassCard>
  );
}

export function LabBookingsPanel({ data, config, saving, run, goToTests }: {
  data: LabOperations; config: PortalConfig; saving: boolean; run: PartnerWrite; goToTests: () => void;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "new" | "active" | "closed">("all");
  const { bookings, tests } = data;
  const groups = {
    all: bookings,
    new: bookings.filter((booking) => booking.status === "new"),
    active: bookings.filter((booking) => booking.status === "accepted" || booking.status === "progress"),
    closed: bookings.filter((booking) => booking.status === "done" || booking.status === "declined"),
  };
  return (
    <ScrollView contentContainerStyle={portalStyles.scroll} keyboardShouldPersistTaps="handled">
      <PageTitle icon={config.icon} title={config.requests.title} subtitle={config.requests.subtitle} />
      {formOpen && tests.length ? (
        <RecordLabBooking tests={tests} saving={saving} run={run} close={() => setFormOpen(false)} />
      ) : (
        <PartnerButton label={tests.length ? "Record a booking" : "Add tests to record a booking"}
          onPress={tests.length ? () => setFormOpen(true) : goToTests} />
      )}
      <FilterPills value={filter} onChange={(value) => setFilter(value as typeof filter)} options={[
        { value: "all", label: "Open & recent" },
        { value: "new", label: "New", count: groups.new.length },
        { value: "active", label: "In progress", count: groups.active.length },
        { value: "closed", label: "Recent closed" },
      ]} />
      {!groups[filter].length && <Text style={styles.muted}>{config.requests.emptyText}</Text>}
      {groups[filter].map((booking) => <LabBookingCard key={booking._id} booking={booking} config={config} saving={saving} run={run} />)}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  form: { gap: 10 },
  title: { fontSize: 16, fontWeight: "800", color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
});
