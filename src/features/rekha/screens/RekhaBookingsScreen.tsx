import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Chip } from "@/components/kit/Parts";
import { DataState, PageHeader } from "@/components/ui";
import { ActionButton } from "@/features/rekha/components/bookings/ActionButton";
import { BookingCard } from "@/features/rekha/components/bookings/BookingCard";
import { RefreshableScreen } from "@/features/rekha/components/bookings/RefreshableScreen";
import { SkeletonList } from "@/features/rekha/components/bookings/Skeleton";
import { useMyBookings, usePatientNames } from "@/features/rekha/hooks/rekhaBookingsHooks";
import { categorize, CATEGORY_LABEL, type BookingCategory, type RkBooking } from "@/features/rekha/services/rekhaBookingsService";
import { ui } from "@/theme/ui";

/**
 * My Rekha bookings. The list is GET /rekha/bookings, which is not paginated by the backend (no page, limit or cursor),
 * so the whole list is loaded and grouped on the device. The grouping rules live in categorize() (rekhaBookingsService.ts).
 */
const TABS: BookingCategory[] = ["active", "upcoming", "completed", "cancelled"];
const EMPTY: Record<BookingCategory, string> = {
  active: "No visit is under way right now.",
  upcoming: "You have no upcoming Rekha bookings.",
  completed: "No completed visits yet.",
  cancelled: "No cancelled or expired bookings."
};

export function RekhaBookingsScreen() {
  const navigation = useNavigation<any>();
  const go = (name: string, params?: object) => navigation.navigate(name as never, params as never);
  const bookings = useMyBookings();
  const names = usePatientNames();
  const [picked, setPicked] = useState<BookingCategory | null>(null);

  const groups = useMemo(() => {
    const now = Date.now();
    const out: Record<BookingCategory, RkBooking[]> = { active: [], upcoming: [], completed: [], cancelled: [] };
    for (const b of bookings.data ?? []) out[categorize(b, now)].push(b);
    out.upcoming.sort((a, b) => (a.startsAt ?? Infinity) - (b.startsAt ?? Infinity));
    return out;
  }, [bookings.data]);

  const tab: BookingCategory = picked ?? TABS.find((t) => groups[t].length > 0) ?? "upcoming";
  const shown = groups[tab];
  const total = bookings.data?.length ?? 0;
  const refresh = () => { void bookings.refetch(); void names.refetch(); };

  const actionsFor = (b: RkBooking) => {
    const now = Date.now();
    const cat = categorize(b, now);
    if (b.status === "pending_payment" && cat === "upcoming") return <ActionButton label="Complete payment" icon="credit-card-outline" onPress={() => go("RekhaPayment", { bookingId: b.id })} />;
    if (cat === "active") return <ActionButton label="Track live visit" icon="map-marker-path" onPress={() => go("RekhaTracking", { bookingId: b.id })} />;
    if (cat === "upcoming" && b.hasWorker) return <ActionButton label="Visit progress" icon="timeline-clock-outline" tone="outline" onPress={() => go("RekhaTracking", { bookingId: b.id })} />;
    if (cat === "completed" && b.finalBill) return <ActionButton label="View bill" icon="receipt-text-outline" tone="outline" onPress={() => go("RekhaBill", { bookingId: b.id })} />;
    return null;
  };

  return (
    <RefreshableScreen onRefresh={refresh} refreshing={bookings.isRefetching}>
      <PageHeader title="My Rekha bookings" />
      <ActionButton label="Book Rekha" icon="plus" onPress={() => go("BookRekha")} />

      {bookings.isLoading ? (
        <SkeletonList />
      ) : (
        <DataState error={bookings.isError} onRetry={() => bookings.refetch()} empty={total === 0} emptyMessage="You have no Rekha bookings yet. Book a Rekha to have a trained companion with you at the hospital.">
          <View style={styles.tabs}>
            {TABS.map((t) => (
              <Chip key={t} label={`${CATEGORY_LABEL[t]} (${groups[t].length})`} selected={tab === t} onPress={() => setPicked(t)} />
            ))}
          </View>
          {shown.length === 0 ? (
            <View style={styles.empty}><Text style={styles.emptyText}>{EMPTY[tab]}</Text></View>
          ) : (
            shown.map((b) => (
              <BookingCard key={b.id} booking={b} patientName={names.data?.[b.patientId]} onPress={() => go("RekhaBookingDetails", { bookingId: b.id })}>
                {actionsFor(b)}
              </BookingCard>
            ))
          )}
        </DataState>
      )}
    </RefreshableScreen>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 16 },
  empty: { paddingVertical: 36, alignItems: "center" },
  emptyText: { fontSize: 14.5, color: ui.muted, textAlign: "center" }
});
