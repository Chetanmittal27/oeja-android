import React from "react";
import { StyleSheet } from "react-native";
import { useRoute, type RouteProp } from "@react-navigation/native";
import type { AppStackParamList } from "@/app/navigation/navigationTypes";
import { Card, SectionLabel } from "@/components/ui";
import { VisitFrame } from "@/features/rekha/components/visit/VisitFrame";
import { KeyValue, Notice } from "@/features/rekha/components/visit/VisitParts";
import { formatMinutes, rupees } from "@/features/rekha/components/visit/visitFormat";
import type { VisitBooking } from "@/features/rekha/services/rekhaVisitService";

/**
 * Final bill, shown as the backend computed it when the service ended.
 * The backend has no balance payment: settle-balance only flips a flag. So this screen shows the balance and does not offer a settle button.
 * There is no receipt endpoint, so there is no download either.
 */
export function RekhaBillScreen() {
  const { params } = useRoute<RouteProp<AppStackParamList, "RekhaBill">>();
  return (
    <VisitFrame title="Final bill" bookingId={params?.bookingId}>
      {(booking) => <Body booking={booking} />}
    </VisitFrame>
  );
}

function Body({ booking }: { booking: VisitBooking }) {
  const bill = booking.finalBill;
  if (!bill) {
    return <Notice title="Not ready yet">The final bill is prepared when the worker ends the service. Come back after the visit.</Notice>;
  }
  const expected = bill.bookedHours !== null ? formatMinutes(bill.bookedHours * 60) : booking.durationMinutes ? formatMinutes(booking.durationMinutes) : "";
  const hasBalance = bill.balanceDuePaise > 0;

  return (
    <>
      <SectionLabel>Time</SectionLabel>
      <Card style={styles.card}>
        {expected ? <KeyValue k="Expected duration" v={expected} /> : null}
        <KeyValue k="Actual duration" v={formatMinutes(bill.actualMinutes)} />
        {bill.graceMinutes > 0 ? <KeyValue k="Grace time applied" v={formatMinutes(bill.graceMinutes)} /> : null}
        {bill.extraBlocks > 0 ? <KeyValue k="Extra half-hour blocks" v={String(bill.extraBlocks)} /> : null}
        <KeyValue k="Billable time" v={formatMinutes(bill.billableMinutes)} last />
      </Card>

      <SectionLabel>Charges</SectionLabel>
      <Card style={styles.card}>
        <KeyValue k="Service charges" v={rupees(bill.serviceFeePaise)} />
        {bill.addonsPaise > 0 ? <KeyValue k="Add-ons" v={rupees(bill.addonsPaise)} /> : null}
        {bill.tripProtectionFeePaise > 0 ? <KeyValue k="Trip protection fee" v={rupees(bill.tripProtectionFeePaise)} /> : null}
        <KeyValue k="Final amount" v={rupees(bill.totalPaise)} strong />
        <KeyValue k="Paid so far" v={rupees(bill.upfrontPaidPaise)} />
        <KeyValue k="Remaining balance" v={rupees(bill.balanceDuePaise)} strong last={bill.refundDuePaise <= 0} />
        {bill.refundDuePaise > 0 ? <KeyValue k="Over-payment calculated" v={rupees(bill.refundDuePaise)} last /> : null}
      </Card>

      {hasBalance ? (
        <Notice tone="warn" title="Balance is not collected in the app">
          Oeja does not take card or UPI payment for this balance inside the app, so there is no pay button. Contact Oeja support to settle {rupees(bill.balanceDuePaise)}.
          {bill.balanceStatus === "paid" ? " The booking has been marked as settled in Oeja's records." : ""}
        </Notice>
      ) : bill.refundDuePaise > 0 ? (
        <Notice tone="warn" title="Refund is not automatic">Oeja calculated an over-payment of {rupees(bill.refundDuePaise)}, but no refund is issued automatically. Contact Oeja support.</Notice>
      ) : (
        <Notice tone="success">Nothing more is due on this booking.</Notice>
      )}
      <Notice>Amounts are calculated by Oeja when the service ends. A downloadable receipt is not available yet.</Notice>
    </>
  );
}

const styles = StyleSheet.create({ card: { paddingHorizontal: 16 } });
