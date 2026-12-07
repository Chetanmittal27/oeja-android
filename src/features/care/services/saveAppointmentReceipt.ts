import { saveReceiptPdf } from "@/services/receipts/saveReceiptPdf";
import { receiptDocument, type ReceiptAppointment } from "./appointmentReceipt";
import type { DemoPayment } from "./demoRazorpay";

export function saveAppointmentReceipt(appointment: ReceiptAppointment, payment: DemoPayment) {
  return saveReceiptPdf(receiptDocument(appointment, payment));
}
