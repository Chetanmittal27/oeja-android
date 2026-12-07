import { useRef, useState } from "react";
import { ActivityIndicator, Alert, RefreshControl, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { useAuthStore } from "@/features/auth/store/authStore";
import { ApiError, getErrorMessage } from "@/services/api/apiError";
import { colors } from "@/theme/colors";
import { useVolunteerDashboard } from "../hooks/useVolunteerDashboard";
import { useVolunteerPush } from "../hooks/useVolunteerPush";
import { volunteerService, type AssignmentAction } from "../services/volunteerService";

const CHANNELS = [
  { key: "inAppEnabled", label: "In-App" },
  { key: "smsEnabled", label: "SMS" },
  { key: "emailEnabled", label: "Email" },
] as const;

function formatDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString();
}

export function VolunteerDashboardScreen() {
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((state) => state.user?.role === "volunteer" ? state.user.id : undefined);
  const signOut = useAuthStore((state) => state.signOut);
  const { profile, assignments, refresh } = useVolunteerDashboard(userId);
  const phoneAlerts = useVolunteerPush(userId, () => { void refresh(); });
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const savingRef = useRef(false);

  const settings = profile.data;
  const savedLocation = settings?.position;
  const available = settings?.isAvailable;
  const onAssignment = settings?.isOnAssignment;
  const canChangeAvailability = !!settings && !profile.isError && !saving
    && (available || (!!savedLocation && !onAssignment));
  const assignment = assignments.data?.assignment;
  const offers = assignments.data?.offers ?? [];

  const reload = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const run = async (task: () => Promise<unknown>, errorTitle: string) => {
    if (!userId || savingRef.current) return;
    const stillSignedIn = () => useAuthStore.getState().user?.id === userId;
    savingRef.current = true;
    setSaving(true);
    try {
      await task();
    } catch (error) {
      if (stillSignedIn()) Alert.alert(errorTitle, getErrorMessage(error));
    } finally {
      if (stillSignedIn()) await refresh();
      savingRef.current = false;
      setSaving(false);
    }
  };

  const updateAvailability = (next: boolean) => {
    if (canChangeAvailability) void run(() => volunteerService.setAvailability(next), "Couldn't update availability");
  };

  const saveLocation = () => void run(async () => {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      throw new ApiError("validation", "Allow location access in your device settings and try again.");
    }
    if (!await Location.hasServicesEnabledAsync()) {
      throw new ApiError("validation", "Turn on location services and try again.");
    }
    let position: Location.LocationObject;
    try {
      position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    } catch {
      throw new ApiError("validation", "Your current location is unavailable. Try again when your device has a location signal.");
    }
    if (useAuthStore.getState().user?.id !== userId) return;
    const { longitude, latitude } = position.coords;
    await volunteerService.setLocation([longitude, latitude]);
  }, "Couldn't save location");

  const respond = (id: string, action: AssignmentAction) =>
    void run(() => volunteerService.respond(id, action), "Couldn't update assignment");

  const confirmDecline = (id: string) => Alert.alert("Decline this offer?", "The offer will be removed from your dashboard.", [
    { text: "Cancel", style: "cancel" },
    { text: "Decline", style: "destructive", onPress: () => respond(id, "decline") },
  ]);

  const confirmClose = (id: string) => Alert.alert("Close this assignment?", "The emergency request will be marked closed.", [
    { text: "Cancel", style: "cancel" },
    { text: "Mark Closed", onPress: () => respond(id, "close") },
  ]);

  return (
    <View style={styles.screen}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={signOut} hitSlop={10} accessibilityRole="button" accessibilityLabel="Sign out">
            <Ionicons name="log-out-outline" size={22} color={colors.primary} />
          </TouchableOpacity>
          <Text style={styles.brand}>SwasthSetu</Text>
          {settings ? (
            <View style={styles.onlineToggle}>
              <Text style={styles.onlineLabel}>{available ? "Online" : "Offline"}</Text>
              <Switch value={available} disabled={!canChangeAvailability} onValueChange={updateAvailability}
                trackColor={{ true: colors.success }} accessibilityLabel="Available for Dispatch" />
            </View>
          ) : null}
        </View>
      </View>

      <ScrollView style={styles.container} contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void reload()} />}>
        <Text style={styles.title}>Volunteer Operations</Text>
        <Text style={styles.subtitle}>Manage your availability, notification channels, and emergency assignments.</Text>

        {profile.isError ? (
          <View style={[styles.card, styles.cardAccentRed]}>
            <Text style={styles.sectionHeading}>Couldn't load volunteer settings</Text>
            <Text style={styles.helperText}>{getErrorMessage(profile.error)}</Text>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => void reload()} accessibilityRole="button">
              <Text style={styles.secondaryBtnText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : settings ? (
          <>
            <View style={[styles.card, styles.cardAccentGreen]}>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, available ? styles.statusDotOn : styles.statusDotOff]} />
                <Text style={styles.statusText}>{onAssignment ? "On an assignment" : available ? "Available for Dispatch" : "Not Available"}</Text>
              </View>
              <TouchableOpacity style={[styles.primaryBtn, !available && styles.primaryBtnAlt]}
                disabled={!canChangeAvailability} onPress={() => updateAvailability(!available)} accessibilityRole="button">
                <Text style={styles.primaryBtnText}>{available ? "Go Offline" : "Go Online"}</Text>
              </TouchableOpacity>
              <View style={styles.divider} />
              <Text style={styles.sectionLabel}>Notification Channels</Text>
              <View style={styles.chipRow}>
                {CHANNELS.map(({ key, label }) => {
                  const selected = settings.notificationPreferences[key];
                  return (
                    <TouchableOpacity key={key} style={[styles.chip, selected && styles.chipActive]} disabled={saving}
                      onPress={() => void run(
                        () => volunteerService.setPreferences({ ...settings.notificationPreferences, [key]: !selected }),
                        "Couldn't save notification preferences",
                      )}
                      accessibilityRole="checkbox" accessibilityState={{ checked: selected, disabled: saving }}>
                      <Text style={[styles.chipText, selected && styles.chipTextActive]}>{label}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              <View style={styles.divider} />
              <Text style={styles.sectionLabel}>Phone Alerts</Text>
              {phoneAlerts.status === "enabled" ? (
                <Text style={styles.helperText}>Phone alerts are enabled on this device.</Text>
              ) : phoneAlerts.status === "unavailable" ? (
                <Text style={styles.helperText}>Phone alerts need a configured Android or iOS build.</Text>
              ) : phoneAlerts.status === "checking" ? (
                <ActivityIndicator color={colors.primary} accessibilityLabel="Checking phone alerts" />
              ) : (
                <>
                  <Text style={styles.helperText}>
                    {phoneAlerts.status === "error"
                      ? "Couldn't activate phone alerts. Try again."
                      : "Get emergency offers even when SwasthSetu is closed."}
                  </Text>
                  <TouchableOpacity style={styles.secondaryBtn} onPress={() => void phoneAlerts.enable()}
                    accessibilityRole="button">
                    <Text style={styles.secondaryBtnText}>
                      {phoneAlerts.status === "blocked" ? "Open notification settings" : "Enable phone alerts"}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <View style={[styles.card, styles.cardAccentBlue]}>
              <Text style={styles.sectionLabel}>Last Shared Location</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={18} color={colors.primary} />
                {savedLocation ? (
                  <Text style={styles.locationText}>{savedLocation.coordinates[1].toFixed(5)}, {savedLocation.coordinates[0].toFixed(5)}</Text>
                ) : <Text style={styles.locationText}>No location shared yet</Text>}
              </View>
              <Text style={styles.helperText}>
                {savedLocation ? formatDate(savedLocation.updatedAt) : "Share your location to go online for nearby dispatches."}
              </Text>
              <TouchableOpacity style={styles.secondaryBtn} onPress={saveLocation} disabled={saving} accessibilityRole="button">
                <Ionicons name="locate-outline" size={16} color={colors.primary} />
                <Text style={styles.secondaryBtnText}>Use My GPS Location</Text>
              </TouchableOpacity>
            </View>
          </>
        ) : <ActivityIndicator color={colors.primary} accessibilityLabel="Loading volunteer settings" />}

        {saving ? <ActivityIndicator color={colors.primary} accessibilityLabel="Saving volunteer changes" /> : null}

        {assignments.isError ? (
          <View style={[styles.card, styles.cardAccentRed]}>
            <Text style={styles.sectionHeading}>Couldn't load dispatches</Text>
            <Text style={styles.helperText}>{getErrorMessage(assignments.error)}</Text>
            <TouchableOpacity style={styles.secondaryBtn} onPress={() => void reload()} accessibilityRole="button">
              <Text style={styles.secondaryBtnText}>Try again</Text>
            </TouchableOpacity>
          </View>
        ) : assignment ? (
          <View style={[styles.card, styles.cardAccentRed, styles.assignmentCard]}>
            <View style={styles.assignmentHeader}>
              <Text style={styles.assignmentTitle}>Active Assignment</Text>
              <View style={styles.statusBadge}><Text style={styles.statusBadgeText}>ACCEPTED</Text></View>
            </View>
            <View style={styles.assignmentDetail}>
              <Text style={styles.assignmentDetailTitle}>{assignment.resolvedAddress}</Text>
              {!!assignment.medicalSummary && <Text style={styles.assignmentDetailBody}>{assignment.medicalSummary}</Text>}
              {!!assignment.acceptedAt && <Text style={styles.helperText}>{formatDate(assignment.acceptedAt)}</Text>}
            </View>
            <TouchableOpacity style={styles.closeBtn} onPress={() => confirmClose(assignment.emergencyId)}
              disabled={saving} accessibilityRole="button">
              <Text style={styles.closeBtnText}>Mark Closed</Text>
            </TouchableOpacity>
          </View>
        ) : assignments.data ? (
          <View style={[styles.card, styles.cardAccentBlue]}>
            <Text style={styles.sectionHeading}>Dispatch Offers</Text>
            {offers.length === 0 && <Text style={styles.helperText}>No pending emergency offers.</Text>}
            {offers.map((offer) => (
              <View key={offer.emergencyId} style={styles.offerCard}>
                <View style={styles.assignmentHeader}>
                  <Text style={styles.assignmentDetailTitle}>Emergency offer</Text>
                  <Text style={styles.assignmentDetailBody}>{offer.action === "Acknowledged" ? "Acknowledged" : "New"}</Text>
                </View>
                <Text style={styles.helperText}>{offer.distanceKm.toFixed(1)} km · {formatDate(offer.notifiedAt)}</Text>
                <TouchableOpacity style={styles.acceptBtn} onPress={() => respond(offer.emergencyId, "accept")}
                  disabled={saving} accessibilityRole="button">
                  <Text style={styles.acceptBtnText}>Accept</Text>
                </TouchableOpacity>
                <View style={styles.assignmentActionsRow}>
                  {offer.action === "Pending" && (
                    <TouchableOpacity style={styles.acknowledgeBtn} onPress={() => respond(offer.emergencyId, "acknowledge")}
                      disabled={saving} accessibilityRole="button">
                      <Text style={styles.acknowledgeBtnText}>Acknowledge</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity style={styles.declineBtn} onPress={() => confirmDecline(offer.emergencyId)}
                    disabled={saving} accessibilityRole="button">
                    <Text style={styles.declineBtnText}>Decline</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        ) : <ActivityIndicator color={colors.primary} accessibilityLabel="Loading dispatches" />}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: { backgroundColor: colors.white, paddingTop: 16, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
    headerRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
    brand: { flex: 1, fontSize: 18, fontWeight: '800', color: colors.primary },
    onlineToggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    onlineLabel: { fontSize: 12.5, fontWeight: '600', color: colors.slate },
    container: { flex: 1 },
    title: { fontSize: 24, fontWeight: '800', color: colors.primary, marginBottom: 6, marginTop: 4 },
    subtitle: { fontSize: 13, color: colors.muted, marginBottom: 18, lineHeight: 19 },
    card: { backgroundColor: colors.white, borderRadius: 16, padding: 18, marginBottom: 16, borderTopWidth: 3, shadowColor: colors.black, shadowOpacity: 0.04, shadowRadius: 8, elevation: 2 },
    cardAccentGreen: { borderTopColor: colors.success },
    cardAccentBlue: { borderTopColor: colors.primary },
    cardAccentRed: { borderTopColor: colors.danger },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    statusDot: { width: 10, height: 10, borderRadius: 5 },
    statusDotOn: { backgroundColor: colors.success },
    statusDotOff: { backgroundColor: colors.trackOff },
    statusText: { fontSize: 14.5, fontWeight: '700', color: colors.text },
    primaryBtn: { backgroundColor: colors.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    primaryBtnAlt: { backgroundColor: colors.success },
    primaryBtnText: { color: colors.white, fontSize: 14.5, fontWeight: '700' },
    divider: { height: 1, backgroundColor: colors.line, marginVertical: 16 },
    sectionLabel: { fontSize: 10.5, fontWeight: '700', color: colors.placeholder, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
    chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    chip: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 14, backgroundColor: colors.inputBg },
    chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
    chipText: { fontSize: 12.5, fontWeight: '600', color: colors.slate },
    chipTextActive: { color: colors.white },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
    locationText: { fontSize: 14.5, fontWeight: '600', color: colors.text },
    secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1.5, borderColor: colors.border, borderRadius: 12, paddingVertical: 13, backgroundColor: colors.inputBg },
    secondaryBtnText: { fontSize: 13.5, fontWeight: '700', color: colors.primary },
    assignmentCard: { backgroundColor: colors.dangerLight },
    assignmentHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 },
    assignmentTitle: { fontSize: 19, fontWeight: '800', color: colors.text },
    statusBadge: { backgroundColor: colors.dangerDark, borderRadius: 20, paddingVertical: 5, paddingHorizontal: 12 },
    statusBadgeText: { color: colors.white, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4 },
    assignmentDetail: { backgroundColor: colors.white, borderRadius: 14, padding: 16, marginBottom: 16 },
    assignmentDetailTitle: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text, lineHeight: 20 },
    assignmentDetailBody: { fontSize: 13, color: colors.slate, lineHeight: 19, marginBottom: 12 },
    acceptBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.success, paddingVertical: 15, borderRadius: 12, marginBottom: 10 },
    acceptBtnText: { color: colors.white, fontSize: 15, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
    acknowledgeBtn: { flex: 1, borderWidth: 1.5, borderColor: colors.text, borderRadius: 12, paddingVertical: 14, alignItems: 'center', backgroundColor: colors.white },
    acknowledgeBtnText: { fontSize: 13.5, fontWeight: '800', color: colors.text, textTransform: 'uppercase', letterSpacing: 0.4 },
    sectionHeading: { fontSize: 19, fontWeight: '800', color: colors.text, marginBottom: 10 },
    offerCard: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, marginTop: 12 },
    helperText: { fontSize: 13, color: colors.textMuted, lineHeight: 19, marginBottom: 10 },
    assignmentActionsRow: { flexDirection: 'row', gap: 10 },
    declineBtn: { flex: 1, backgroundColor: colors.warning, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    declineBtnText: { color: colors.white, fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
    closeBtn: { backgroundColor: colors.navy, paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
    closeBtnText: { color: colors.white, fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.4 },
});
