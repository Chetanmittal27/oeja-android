import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { Card as KitCard, Chevron, ListRow, SectionTitle } from "@/components/kit/Parts";
import { Card, PageHeader } from "@/components/ui";
import { useDashProfile } from "@/features/home/hooks/homeHooks";
import { ActionButton } from "@/features/rekha/components/bookings/ActionButton";
import { BookingCard } from "@/features/rekha/components/bookings/BookingCard";
import { RefreshableScreen } from "@/features/rekha/components/bookings/RefreshableScreen";
import { SkeletonCard } from "@/features/rekha/components/bookings/Skeleton";
import { callEmergencyNumber } from "@/features/rekha/components/tracking/EmergencyBar";
import { useMyBookings, usePatientNames, useServicePrices } from "@/features/rekha/hooks/rekhaBookingsHooks";
import { categorize, pickFeatured, type RkServicePrice } from "@/features/rekha/services/rekhaBookingsService";
import { rupees } from "@/features/rekha/services/rekhaService";
import { colors } from "@/theme/colors";
import { ui } from "@/theme/ui";

const STEPS = [
  { title: "Choose your visit", text: "Pick the hospital, date and time, and who the visit is for." },
  { title: "Pay to confirm", text: "Your booking is confirmed once payment is complete." },
  { title: "A worker accepts", text: "You see their details and a meeting code to share when you meet." },
  { title: "Follow the visit", text: "Watch progress, message your worker, then rate the visit." }
];

/** Where each priced service starts in the app. Package visits use the hospital booking form; the rest use the hourly form. */
const SERVICE_ROUTE: Record<RkServicePrice["code"], string> = { half: "BookRekha", full: "BookRekha", hourly: "RekhaHourlyBooking", report_pickup: "RekhaHourlyBooking", park_walk: "RekhaHourlyBooking" };

export function RekhaHomeScreen() {
  const navigation = useNavigation<any>();
  const go = (name: string, params?: object) => navigation.navigate(name as never, params as never);
  const profile = useDashProfile();
  const bookings = useMyBookings();
  const names = usePatientNames();
  const prices = useServicePrices();

  const list = bookings.data ?? [];
  const featured = pickFeatured(list);
  const firstName = profile.data?.firstName;
  const refresh = () => { void bookings.refetch(); void prices.refetch(); void profile.refetch(); void names.refetch(); };

  const featuredAction = () => {
    if (!featured) return null;
    const cat = categorize(featured);
    if (featured.status === "pending_payment") return <ActionButton label="Complete payment" icon="credit-card-outline" onPress={() => go("RekhaPayment", { bookingId: featured.id })} />;
    if (cat === "active" || featured.hasWorker) return <ActionButton label={cat === "active" ? "Track live visit" : "Visit progress"} icon="map-marker-path" onPress={() => go("RekhaTracking", { bookingId: featured.id })} />;
    return null;
  };

  return (
    <RefreshableScreen onRefresh={refresh} refreshing={bookings.isRefetching || prices.isRefetching} footer={<ActionButton label="Book assistance" icon="account-plus-outline" onPress={() => go("BookRekha")} />}>
      <PageHeader title="Oeja Rekha" />

      <View style={styles.hero}>
        <Text style={styles.heroHello}>{firstName ? `Hello, ${firstName}` : "Hello"}</Text>
        <Text style={styles.heroTitle}>A trusted companion for every hospital visit</Text>
        <Text style={styles.heroText}>Oeja Rekha is a verified, trained companion who stays with you or your family member at the hospital: through queues, tests and reports, while your family follows along.</Text>
      </View>

      <SectionTitle>Your visit</SectionTitle>
      {bookings.isLoading ? (
        <SkeletonCard lines={2} />
      ) : bookings.isError ? (
        <Pressable onPress={() => bookings.refetch()} accessibilityRole="button" style={styles.soft}>
          <Text style={styles.softText}>We could not load your bookings. Tap to try again.</Text>
        </Pressable>
      ) : featured ? (
        <BookingCard booking={featured} patientName={names.data?.[featured.patientId]} onPress={() => go("RekhaBookingDetails", { bookingId: featured.id })}>
          {featuredAction()}
        </BookingCard>
      ) : (
        <View style={styles.soft}><Text style={styles.softText}>You have no active or upcoming Rekha visit. Tap Book assistance to arrange one.</Text></View>
      )}

      <KitCard style={styles.rowCard}>
        <ListRow first icon="clipboard-list-outline" tone="teal" title="My bookings" sub={bookings.data ? `${list.length} ${list.length === 1 ? "booking" : "bookings"} in total` : "Active, upcoming, completed and cancelled"} tileSize={48} trailing={<Chevron />} onPress={() => go("RekhaBookings")} />
      </KitCard>

      <SectionTitle>Services and prices</SectionTitle>
      {prices.isLoading ? (
        <SkeletonCard lines={2} />
      ) : prices.isError ? (
        <Pressable onPress={() => prices.refetch()} accessibilityRole="button" style={styles.soft}>
          <Text style={styles.softText}>We could not load prices. Tap to try again.</Text>
        </Pressable>
      ) : !prices.data?.length ? (
        <View style={styles.soft}><Text style={styles.softText}>Prices are not available right now. Please check again shortly.</Text></View>
      ) : (
        prices.data.map((s) => (
          <Pressable key={s.code} onPress={() => go(SERVICE_ROUTE[s.code])} accessibilityRole="button" accessibilityLabel={`${s.label}, ${rupees(s.amountPaise)} ${s.unit}. Book`} style={({ pressed }) => [pressed && { opacity: 0.85 }]}>
            <Card style={styles.service}>
              <View style={styles.serviceCopy}>
                <Text style={styles.serviceTitle}>{s.label}</Text>
                <Text style={styles.serviceText}>{s.detail}</Text>
              </View>
              <View style={styles.priceBox}>
                <Text style={styles.priceFrom}>{s.code === "hourly" ? "from" : ""}</Text>
                <Text style={styles.price}>{rupees(s.amountPaise)}</Text>
                <Text style={styles.priceUnit}>{s.unit}</Text>
              </View>
            </Card>
          </Pressable>
        ))
      )}

      <SectionTitle>How it works</SectionTitle>
      <Card style={styles.steps}>
        {STEPS.map((s, i) => (
          <View key={s.title} style={styles.step}>
            <View style={styles.stepNum}><Text style={styles.stepNumText}>{i + 1}</Text></View>
            <View style={styles.stepCopy}>
              <Text style={styles.stepTitle}>{s.title}</Text>
              <Text style={styles.stepText}>{s.text}</Text>
            </View>
          </View>
        ))}
      </Card>

      <SectionTitle>Booking for family</SectionTitle>
      <KitCard>
        <ListRow first icon="account-group-outline" tone="indigo" title="Family access" sub="Let a family member book and follow visits for you, or manage who can" subLines={2} tileSize={48} trailing={<Chevron />} onPress={() => go("Family")} />
      </KitCard>

      <SectionTitle>Help</SectionTitle>
      <Card style={styles.help}>
        <View style={styles.helpRow}>
          <MaterialCommunityIcons name="lifebuoy" size={24} color={ui.primary} />
          <Text style={styles.helpText}>Open a booking to message your worker or report a problem. In an emergency, call 112 straight away.</Text>
        </View>
        <ActionButton label="Call 112" icon="phone-outline" tone="danger" onPress={callEmergencyNumber} />
      </Card>
    </RefreshableScreen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: ui.navy, borderRadius: 22, padding: 20, gap: 8 },
  heroHello: { fontSize: 15, fontWeight: "700", color: colors.primaryLight },
  heroTitle: { fontSize: 24, lineHeight: 30, fontWeight: "800", color: colors.white },
  heroText: { fontSize: 15, lineHeight: 22, color: colors.primaryLight },
  soft: { backgroundColor: ui.card, borderRadius: 16, borderWidth: 1, borderColor: ui.border, padding: 16, minHeight: 52, justifyContent: "center" },
  softText: { fontSize: 14.5, color: ui.textSoft, lineHeight: 21 },
  rowCard: { marginTop: 12 },
  service: { padding: 16, marginBottom: 10, flexDirection: "row", gap: 12, alignItems: "center" },
  serviceCopy: { flex: 1 },
  serviceTitle: { fontSize: 16.5, fontWeight: "800", color: ui.text },
  serviceText: { fontSize: 13.5, color: ui.textSoft, marginTop: 3, lineHeight: 19 },
  priceBox: { alignItems: "flex-end", minWidth: 70 },
  priceFrom: { fontSize: 12, color: ui.muted },
  price: { fontSize: 20, fontWeight: "800", color: ui.primary },
  priceUnit: { fontSize: 12, color: ui.muted },
  steps: { padding: 16, gap: 14 },
  step: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  stepNum: { width: 30, height: 30, borderRadius: 15, backgroundColor: ui.primaryTint, alignItems: "center", justifyContent: "center" },
  stepNumText: { fontSize: 15, fontWeight: "800", color: ui.primary },
  stepCopy: { flex: 1 },
  stepTitle: { fontSize: 15.5, fontWeight: "700", color: ui.text },
  stepText: { fontSize: 13.5, color: ui.textSoft, marginTop: 2, lineHeight: 19 },
  help: { padding: 16, gap: 14 },
  helpRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  helpText: { flex: 1, fontSize: 14.5, color: ui.textSoft, lineHeight: 21 }
});
