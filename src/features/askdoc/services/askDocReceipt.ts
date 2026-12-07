import { formatAmount } from "@/features/care/services/appointmentReceipt";
import { paymentMethodLabel, type DemoPayment } from "@/features/care/services/demoRazorpay";
import { saveReceiptPdf } from "@/services/receipts/saveReceiptPdf";
import type { AskDocCheckout, AskDocDoctor } from "./askDocService";

const receiptTime = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short",
});
const fileId = (reference: string) => reference.replace(/[^a-z0-9-]/gi, "");

export function saveAskDocDemoReceipt(doctor: AskDocDoctor, patient: string, payment: DemoPayment) {
  const reference = `DEMO-${payment.completedAt}`;
  return saveReceiptPdf({
    title: "AskDoc demo payment receipt",
    name: `Oeja-AskDoc-${reference}.pdf`,
    rows: [
      ["Demo reference", reference],
      ["Patient", patient],
      ["Doctor", doctor.name],
      ["Specialty", doctor.specialty],
      ["Payment method", paymentMethodLabel(payment.method)],
      ["Recorded on", `${receiptTime.format(payment.completedAt)} IST`],
      ["Demo consultation fee", formatAmount(payment.amount)],
      ["Actual amount charged", formatAmount(0)],
    ].filter(([, value]) => value),
    note: "Payment was simulated. No appointment was booked.",
  });
}

export function saveAskDocPaidReceipt(checkout: AskDocCheckout, patient: string) {
  if (!["paid", "confirming", "confirmed"].includes(checkout.status)) {
    return Promise.reject(new Error("Payment has not been verified."));
  }

  return saveReceiptPdf({
    title: "AskDoc payment receipt",
    name: `Oeja-AskDoc-${fileId(checkout.id)}.pdf`,
    rows: [
      ["Checkout reference", checkout.id],
      ["Appointment reference", checkout.appointment?.id ?? ""],
      ["Patient", patient],
      ["Doctor", checkout.doctorName],
      ["Specialty", checkout.specialty],
      ["Payment status", "Verified"],
      ["Amount paid", formatAmount(checkout.amount / 100)],
    ].filter(([, value]) => value),
    note: "Payment verified by AskDoc through Razorpay.",
  });
}
