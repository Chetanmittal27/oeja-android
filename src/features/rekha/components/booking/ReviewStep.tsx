import React from "react";
import { DataState } from "@/components/ui";
import { useRekhaPatients } from "@/features/rekha/hooks/rekhaHooks";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { Heading, Notice } from "./BookingUi";
import { BookingSummary, PriceBreakdown } from "./SummaryParts";
import type { BookingPrice } from "./useBookingPrice";

export function ReviewStep({ price }: { price: BookingPrice }) {
  const form = useBookingStore();
  const patients = useRekhaPatients();
  const instant = form.bookingMode === "instant";

  return (
    <>
      <Heading hint="Please check everything before you pay.">Review your booking</Heading>
      <BookingSummary form={form} patients={patients.data ?? []} />

      <Heading>Price</Heading>
      <DataState loading={price.loading} error={price.error} empty={!price.loading && !price.error && price.payNowPaise === null} emptyMessage="The price is not available for this booking yet. Go back and check your choices." onRetry={price.refetch}>
        <PriceBreakdown price={price} />
      </DataState>

      <Notice style={{ marginTop: 16 }} title="What happens next">
        {`After you confirm, your booking is held for a short time while you pay. If the time runs out, it is released and you can book again.${instant ? " Instant bookings cannot be cancelled once payment is confirmed." : ""}`}
      </Notice>
    </>
  );
}
