import React from "react";
import { StyleSheet, Text } from "react-native";
import { Card, DataState, PageHeader, Screen } from "@/components/ui";
import { useVisitBooking } from "@/features/rekha/hooks/rekhaVisitHooks";
import type { VisitBooking } from "@/features/rekha/services/rekhaVisitService";
import { colors } from "@/theme/colors";
import { formatDate, formatSlot } from "./visitFormat";

interface Props {
  title: string;
  bookingId?: string;
  /** Skip the page ScrollView (the chat scrolls its own list). */
  scroll?: boolean;
  footer?: (booking: VisitBooking) => React.ReactNode;
  children: (booking: VisitBooking) => React.ReactNode;
}

export const visitSubtitle = (b: VisitBooking) => [b.hospitalName, [formatDate(b.date), formatSlot(b.slotStart)].filter(Boolean).join(" ")].filter(Boolean).join(" · ");

/** Shared frame for the per-booking Rekha screens: header, booking loading/error/empty states, 560 px web width. */
export function VisitFrame({ title, bookingId, scroll = true, footer, children }: Props) {
  const q = useVisitBooking(bookingId);
  return (
    <Screen scroll={scroll} contentStyle={scroll ? undefined : { flex: 1 }} footer={q.data && footer ? footer(q.data) : undefined}>
      <PageHeader title={title} subtitle={q.data ? visitSubtitle(q.data) : undefined} />
      {!bookingId ? (
        <Card style={styles.card}><Text style={styles.text}>Open this from a booking in My Rekha bookings.</Text></Card>
      ) : (
        <DataState loading={q.isLoading} error={q.isError} empty={!q.data} emptyMessage="This booking is unavailable." onRetry={() => void q.refetch()}>
          {q.data ? children(q.data) : null}
        </DataState>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16 },
  text: { fontSize: 15, color: colors.textMuted, lineHeight: 22 }
});
