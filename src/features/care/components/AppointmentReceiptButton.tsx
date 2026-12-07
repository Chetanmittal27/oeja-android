import { ReceiptDownloadButton } from "@/components/ui/ReceiptDownloadButton";
import type { ReceiptAppointment } from "../services/appointmentReceipt";
import type { DemoPayment } from "../services/demoRazorpay";
import { saveAppointmentReceipt } from "../services/saveAppointmentReceipt";

export function AppointmentReceiptButton({ appointment, payment }: { appointment: ReceiptAppointment; payment: DemoPayment }) {
  return <ReceiptDownloadButton save={() => saveAppointmentReceipt(appointment, payment)} />;
}
