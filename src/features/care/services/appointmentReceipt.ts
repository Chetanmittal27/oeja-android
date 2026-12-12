import type { DashAppointment } from "@/features/home/services/patientDashboardService";
import { secureStorage } from "@/security/secureStorage";
import { paymentMethodLabel, type DemoPayment } from "./demoRazorpay";

export const receiptQueryKey = (owner: string, appointmentId: string) =>
  ["patient", owner, "appointment-receipt", appointmentId] as const;

const storageKey = (appointmentId: string) => `appt.receipt.${appointmentId}`;

export async function saveAppointmentPayment(owner: string, appointmentId: string, payment: DemoPayment) {
  await secureStorage.set(storageKey(appointmentId), JSON.stringify({ owner, payment }));
}

export async function loadAppointmentPayment(owner: string, appointmentId: string): Promise<DemoPayment | null> {
  if (!/^[A-Za-z0-9._-]{1,51}$/.test(appointmentId)) return null;
  const value = await secureStorage.get(storageKey(appointmentId));
  if (!value) return null;
  const stored = JSON.parse(value) as { owner?: string; payment?: DemoPayment };
  const payment = stored?.payment;
  if (stored?.owner !== owner || !payment || !paymentMethodLabel(payment.method) ||
    !Number.isFinite(payment.amount) || payment.amount < 0 ||
    !Number.isFinite(payment.completedAt) || payment.completedAt <= 0) return null;
  return payment;
}

export interface ReceiptAppointment {
  id: string;
  patientName: string;
  doctorName: string;
  specialty: string;
  date: string;
  time: string;
  durationMinutes?: number;
  visitType: string;
  clinic: string;
  address: string;
}

export const displayDate = (date: string) => date.split("-").reverse().join("-");

export const formatTime = (value: string) => {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value);
  if (!match) return value;
  const hour = Number(match[1]);
  return `${hour % 12 || 12}:${match[2]} ${hour >= 12 ? "PM" : "AM"}`;
};

export const visitTypeLabel = (mode: string) =>
  mode === "Online" ? "Online consultation" : mode === "Offline" ? "Visit clinic" : mode;

export const formatAmount = (fee: number) =>
  `₹${fee.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

export function receiptAppointment(appointment: DashAppointment, patientName: string): ReceiptAppointment {
  return {
    id: appointment.id,
    patientName,
    doctorName: appointment.doctorName,
    specialty: appointment.specialty,
    date: displayDate(appointment.date),
    time: formatTime(appointment.timeSlot),
    durationMinutes: appointment.mode === "Offline" ? undefined : appointment.durationMinutes ?? undefined,
    visitType: visitTypeLabel(appointment.mode),
    clinic: appointment.mode === "Offline" ? appointment.hospital : "",
    address: appointment.mode === "Offline" ? appointment.clinicAddress || "Unavailable" : "",
  };
}

export function receiptDocument(appointment: ReceiptAppointment, payment: DemoPayment) {
  const reference = appointment.id || `demo-${payment.completedAt}`;
  return {
    title: "Appointment payment receipt",
    name: `Oeja-receipt-${reference.replace(/[^a-z0-9-]/gi, "")}.pdf`,
    rows: [
      ["Appointment reference", reference],
      ["Patient", appointment.patientName],
      ["Doctor", appointment.doctorName],
      ["Specialty", appointment.specialty],
      ["Date", appointment.date],
      ["Time slot", appointment.time],
      ["Consultation length", appointment.durationMinutes ? `${appointment.durationMinutes} min` : ""],
      ["Visit type", appointment.visitType],
      ["Clinic", appointment.clinic],
      ["Address", appointment.address],
      ["Payment method", paymentMethodLabel(payment.method)],
      ["Recorded on", new Intl.DateTimeFormat("en-IN", {
        timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short",
      }).format(payment.completedAt) + " IST"],
      ["Consultation fee", formatAmount(payment.amount)],
      ["Actual amount charged", "₹0"],
    ].filter(([, value]) => value),
    note: payment.method === "free" ? "This appointment did not require payment."
      : "Demo receipt. The payment was simulated and no money was collected.",
  };
}
