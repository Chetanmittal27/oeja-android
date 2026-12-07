import { formatAmount } from "@/features/care/services/appointmentReceipt";
import { paymentMethodLabel, type DemoPayment } from "@/features/care/services/demoRazorpay";
import { saveReceiptPdf } from "@/services/receipts/saveReceiptPdf";

const receiptTime = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export function saveScanDemoReceipt(input: { caseNo: string; patient: string; scan: string; tier: string }, payment: DemoPayment) {
  const reference = `DEMO-${payment.completedAt}`;
  return saveReceiptPdf({
    title: "OejaScan demo payment receipt",
    name: `Oeja-Scan-${input.caseNo.replace(/[^a-z0-9-]/gi, "")}.pdf`,
    rows: [
      ["Demo reference", reference],
      ["Case number", input.caseNo],
      ["Patient", input.patient],
      ["Scan", input.scan],
      ["Service tier", input.tier],
      ["Payment method", paymentMethodLabel(payment.method)],
      ["Recorded on", `${receiptTime.format(payment.completedAt)} IST`],
      ["Demo scan fee", formatAmount(payment.amount)],
      ["Actual amount charged", formatAmount(0)],
    ].filter(([, value]) => value) as [string, string][],
    note: "Payment was simulated. No money was charged.",
  });
}
