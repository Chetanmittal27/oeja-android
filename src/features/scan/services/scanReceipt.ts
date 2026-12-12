import { formatAmount } from "@/features/care/services/appointmentReceipt";
import { paymentMethodLabel, type DemoPayment } from "@/features/care/services/demoRazorpay";
import { secureStorage } from "@/security/secureStorage";
import { saveReceiptPdf } from "@/services/receipts/saveReceiptPdf";
import type { ScanVerifiedReceipt } from "../types/scanTypes";

export const scanDemoReceiptKey = (owner: string, caseId: string) => ["patient", owner, "scan", "demo-receipt", caseId] as const;
const storageKey = (caseId: string) => `scan.receipt.${caseId}`;

export async function saveScanDemoPayment(owner: string, caseId: string, payment: DemoPayment) {
  await secureStorage.set(storageKey(caseId), JSON.stringify({ owner, payment }));
}

export async function loadScanDemoPayment(owner: string, caseId: string): Promise<DemoPayment | null> {
  if (!/^[a-z0-9._-]{1,51}$/i.test(caseId)) return null;
  const stored = await secureStorage.get(storageKey(caseId));
  if (!stored) return null;
  const record = JSON.parse(stored) as { owner?: string; payment?: DemoPayment };
  const payment = record?.payment;
  if (record?.owner !== owner || !payment || !paymentMethodLabel(payment.method) ||
    !Number.isFinite(payment.amount) || payment.amount < 0 ||
    !Number.isFinite(payment.completedAt) || payment.completedAt <= 0) return null;
  return payment;
}

export interface ScanReceiptDetails { caseNo: string; patient: string; scan: string; tier: string }

const receiptTime = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

export function saveScanDemoReceipt(input: ScanReceiptDetails, payment: DemoPayment) {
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

export function saveScanVerifiedReceipt(input: ScanReceiptDetails, payment: ScanVerifiedReceipt) {
  return saveReceiptPdf({
    title: "OejaScan payment receipt",
    name: `Oeja-Scan-${input.caseNo.replace(/[^a-z0-9-]/gi, "")}.pdf`,
    rows: [
      ["Case number", input.caseNo],
      ["Patient", input.patient],
      ["Scan", input.scan],
      ["Service tier", input.tier],
      ["Provider", "Razorpay"],
      ["Payment status", payment.status],
      ["Authorized amount", formatAmount(payment.amount)],
      ["Authorized on", `${receiptTime.format(payment.authorizedAt)} IST`],
      ...(payment.capturedAt ? [["Captured on", `${receiptTime.format(payment.capturedAt)} IST`]] : []),
      ...(payment.refundedAt ? [["Refunded on", `${receiptTime.format(payment.refundedAt)} IST`]] : []),
    ].filter(([, value]) => value) as [string, string][],
    note: payment.capturedAt ? "Payment capture was verified by OejaScan." : "This receipt records a verified payment authorization.",
  });
}
