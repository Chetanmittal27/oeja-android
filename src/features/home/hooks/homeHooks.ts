import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { NotificationItem } from "@/features/home/types/homeTypes";
import { patientDashboardService, type DashAppointment, type DashNotification } from "@/features/home/services/patientDashboardService";
import { useAuthStore } from "@/features/auth/store/authStore";
import { useAccountChanges, useForegroundScreen } from "@/services/api/useAccountChanges";

/** The dashboard has no push channel yet, so every section re-reads the server on this interval while a screen using it is open. */
export const LIVE_REFRESH_MS = 30_000;

const live = { refetchInterval: LIVE_REFRESH_MS, staleTime: 10_000 } as const;

/** Queries only run for a signed-in patient (the endpoints are Patient-only), and are keyed by user so accounts never share a cache. */
export function usePatientScope() {
  const user = useAuthStore((s) => s.user);
  const enabled = !!user && user.role === "patient" && !user.isDemoUser;
  return { enabled, uid: user?.id ?? "none" };
}

export function useDashProfile() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "profile"], queryFn: patientDashboardService.profile, enabled, staleTime: 5 * 60_000 });
}

export function useDashMembers() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "members"], queryFn: patientDashboardService.members, enabled, staleTime: 60_000 });
}

export function useDashAppointments() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "appointments"], queryFn: patientDashboardService.appointments, enabled, ...live });
}

export function useBookingDoctors() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "booking-doctors"], queryFn: patientDashboardService.bookingDoctors, enabled, ...live });
}

/** Availability of the chosen doctor only; refetched whenever the doctor changes, and every few seconds while open. */
export function useDoctorAvailability(doctorId: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "doctor-availability", doctorId], queryFn: () => patientDashboardService.doctorAvailability(doctorId), enabled: enabled && !!doctorId, ...live });
}

export function useBookAppointment() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: patientDashboardService.bookAppointment,
    onError: () => qc.invalidateQueries({ queryKey: ["patient", uid, "doctor-availability"] }),
    onSuccess: () => Promise.all([
      qc.invalidateQueries({ queryKey: ["patient", uid, "appointments"] }),
      qc.invalidateQueries({ queryKey: ["patient", uid, "doctor-availability"] }),
    ]),
  });
}

export function useDashRekhaVisits() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "rekha"], queryFn: patientDashboardService.rekhaVisits, enabled, ...live });
}

/** `patientId` undefined means the signed-in patient's own Vault. */
export function useDashRecords(patientId?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "records", patientId ?? "self"], queryFn: () => patientDashboardService.records(patientId), enabled, ...live });
}

const dayStart = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

export function relativeAgo(t: number | null, now = Date.now()): string {
  if (t === null) return "";
  const mins = Math.max(0, Math.round((now - t) / 60_000));
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  if (mins < 24 * 60) return `${Math.floor(mins / 60)}h`;
  return `${Math.floor(mins / (24 * 60))}d`;
}

const TYPE_VIEW: Record<string, Pick<NotificationItem, "title" | "category" | "icon" | "tone" | "route" | "action">> = {
  Appointment: { title: "Appointment update", category: "Care", icon: "stethoscope", tone: "green", route: "PatientAppointments" },
  Prescription: { title: "New prescription", category: "Reports", icon: "pill", tone: "blue", route: "Vault" },
  RecordAccessRequest: { title: "Record access request", category: "Reports", icon: "file-document-outline", tone: "orange", route: "PatientMedicalRecords", action: "Review" },
  RecordAccessResponse: { title: "Record access update", category: "ABHA", icon: "card-account-details-outline", tone: "indigo", route: "Abha" },
  Emergency: { title: "Emergency alert", category: "Care", icon: "alert-outline", tone: "pink" },
  System: { title: "Oeja update", category: "Care", icon: "bell-outline", tone: "indigo" }
};

/** Link older status notifications only when the patient's appointment can be identified unambiguously. */
function notificationAppointment(n: DashNotification, appointments: DashAppointment[]): string | undefined {
  if (n.type !== "Appointment") return undefined;
  if (n.relatedId) return n.relatedId;

  const meetingLink = / Join via Zoom: (https?:\/\/[^\s|]+)/.exec(n.message)?.[1];
  const status = /^Your appointment for (.+?) has been marked as (?:Scheduled|Accepted|Rejected|Completed|Cancelled)\./.exec(n.message);
  const matches = appointments.filter((appointment) => meetingLink
    ? appointment.meetingLink === meetingLink
    : !!status && n.createdAt !== null && appointment.createdAt !== null &&
      appointment.createdAt <= n.createdAt && (appointment.testName || "Consultation") === status[1]);
  return matches.length === 1 ? matches[0].id : undefined;
}

export function toNotificationItem(n: DashNotification, now = Date.now(), appointments: DashAppointment[] = []): NotificationItem {
  const view = TYPE_VIEW[n.type] ?? TYPE_VIEW.System;
  const appointmentId = notificationAppointment(n, appointments);
  const scanCaseId = n.type === "System" && n.message.startsWith("Your OejaScan report (") ? n.relatedId || undefined : undefined;
  const bookingId = ["RekhaChat", "RekhaChatReady"].includes(n.type) ? n.relatedId || undefined : undefined;
  const today = n.createdAt !== null && n.createdAt >= dayStart(now);
  return {
    id: n.id,
    title: bookingId ? "Rekha chat" : scanCaseId ? "OejaScan report ready" : view.title,
    description: n.message,
    time: relativeAgo(n.createdAt, now),
    group: today ? "Today" : "Earlier",
    category: bookingId ? "Rekha" : view.category,
    icon: bookingId ? "message-text-outline" : view.icon,
    tone: view.tone,
    route: bookingId ? "RekhaChat" : appointmentId ? "PatientAppointmentDetail" : scanCaseId ? "ScanReport" : view.route,
    appointmentId,
    scanCaseId,
    bookingId,
    action: n.isRead ? undefined : view.action,
    read: n.isRead
  };
}

export function useRawNotifications() {
  const { enabled, uid } = usePatientScope();
  const focused = useForegroundScreen();
  const query = useQuery({
    queryKey: ["patient", uid, "notifications"], queryFn: patientDashboardService.notifications, enabled,
    ...live, refetchInterval: focused ? LIVE_REFRESH_MS : false,
  });
  useAccountChanges({ active: enabled && focused, userId: uid, event: "notification", updatedAt: query.dataUpdatedAt, refresh: () => { void query.refetch(); } });
  return query;
}

export function useNotifications() {
  const q = useRawNotifications();
  const appointments = useDashAppointments();
  const data = useMemo(() => (q.data ?? []).map((n) => toNotificationItem(n, Date.now(), appointments.data)), [q.data, appointments.data]);
  return { ...q, data };
}

export function useUnreadCount(): number {
  const q = useRawNotifications();
  return (q.data ?? []).filter((n) => !n.isRead).length;
}

export function useMarkNotificationsRead() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: async (ids: string[]) => { await Promise.all(ids.map((id) => patientDashboardService.markNotificationRead(id))); },
    onSettled: () => qc.invalidateQueries({ queryKey: ["patient", uid, "notifications"] })
  });
}
