import { StyleSheet, Text } from "react-native";
import { Card, SectionLabel } from "@/components/ui";
import { ReceiptDownloadButton } from "@/components/ui/ReceiptDownloadButton";
import { AppointmentDetailField } from "@/features/care/components/AppointmentDetailField";
import { formatAmount } from "@/features/care/services/appointmentReceipt";
import { paymentMethodLabel, type DemoPayment } from "@/features/care/services/demoRazorpay";
import { colors } from "@/theme/colors";
import { saveScanDemoReceipt, saveScanVerifiedReceipt, type ScanReceiptDetails } from "../services/scanReceipt";
import type { ScanVerifiedReceipt } from "../types/scanTypes";

type Props = { details: ScanReceiptDetails } & (
  { demo: DemoPayment; verified?: never } | { demo?: never; verified: ScanVerifiedReceipt }
);

export function ScanReceiptCard({ details, demo, verified }: Props) {
  return (
    <Card style={styles.card}>
      <SectionLabel>{demo ? "Demo payment receipt" : "Payment receipt"}</SectionLabel>
      <AppointmentDetailField label="Case number" value={details.caseNo} />
      <AppointmentDetailField label={demo ? "Scan fee" : "Authorized amount"} value={formatAmount(demo ? demo.amount : verified.amount)} />
      {demo ? (
        <>
          <AppointmentDetailField label="Payment method" value={paymentMethodLabel(demo.method)} />
          <Text style={styles.detail}>Demo payment recorded. No money was charged.</Text>
          <ReceiptDownloadButton save={() => saveScanDemoReceipt(details, demo)} />
        </>
      ) : (
        <>
          <AppointmentDetailField label="Payment status" value={verified.status} />
          <ReceiptDownloadButton save={() => saveScanVerifiedReceipt(details, verified)} />
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { padding: 15, marginBottom: 12, gap: 9 },
  detail: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
});
