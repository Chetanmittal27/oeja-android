import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import { onSessionReset } from "@/store/sessionReset";
import type { DashAppointment } from "./patientDashboardService";

const MINUTE_MS = 60_000;
const PREFIX = "appt-reminder-";
const CHANNEL = "appointments";
const clinicLeads = [
  { minutes: 240, title: "Clinic visit in 4 hours" },
  { minutes: 60, title: "Clinic visit in 1 hour" },
];
const onlineLeads = [{ minutes: 10, title: "Appointment in 10 minutes" }];
let askedPermission = false;
let pendingSync = Promise.resolve();

async function setup() {
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: "Appointment reminders", importance: Notifications.AndroidImportance.HIGH,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (askedPermission || !current.canAskAgain) return false;
  askedPermission = true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

function queueSync(task: () => Promise<void>) {
  // The patient stack and appointment cache may update while the native scheduler is still working.
  pendingSync = pendingSync.then(task).catch(() => {
    // Reminder scheduling should never interrupt booking or opening an appointment.
  });
  return pendingSync;
}

export function syncAppointmentReminders(appointments: DashAppointment[], ownerId: string): Promise<void> {
  if (Platform.OS === "web") return Promise.resolve();
  return queueSync(async () => {
    const now = Date.now();
    const wanted = new Map<string, { appointment: DashAppointment; fireAt: number; title: string }>();
    for (const appointment of appointments) {
      if (!["Scheduled", "Accepted"].includes(appointment.status) || appointment.startsAt === null) continue;
      const leads = appointment.mode === "Offline" ? clinicLeads : onlineLeads;
      for (const { minutes, title } of leads) {
        const fireAt = appointment.startsAt - minutes * MINUTE_MS;
        if (fireAt > now) wanted.set(`${PREFIX}${appointment.id}-${minutes}`, { appointment, fireAt, title });
      }
    }

    for (const notification of await Notifications.getAllScheduledNotificationsAsync()) {
      if (!notification.identifier.startsWith(PREFIX)) continue;
      const target = wanted.get(notification.identifier);
      const { data } = notification.content;
      if (target && data?.fireAt === target.fireAt && data.ownerId === ownerId) {
        wanted.delete(notification.identifier);
      } else {
        await Notifications.cancelScheduledNotificationAsync(notification.identifier);
      }
    }
    if (!wanted.size || !(await setup())) return;

    for (const [identifier, { appointment, fireAt, title }] of wanted) {
      if (fireAt <= Date.now() || appointment.startsAt === null) continue;
      const clinic = appointment.mode === "Offline";
      const clock = new Date(appointment.startsAt).toLocaleTimeString("en-IN", {
        hour: "numeric", minute: "2-digit", hour12: true, timeZone: clinic ? "Asia/Kolkata" : undefined,
      }).toUpperCase();
      await Notifications.scheduleNotificationAsync({
        identifier,
        content: {
          title,
          body: clinic ? `Your visit with ${appointment.doctorName} starts at ${clock} IST. Open your appointment for the clinic address.`
            : `${appointment.doctorName} at ${clock}. Please be ready.`,
          sound: true,
          data: { type: CHANNEL, appointmentId: appointment.id, ownerId, fireAt },
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: new Date(fireAt), channelId: CHANNEL },
      });
    }
  });
}

export function subscribeToAppointmentReminderTaps(ownerId: string, open: (id: string) => boolean) {
  if (Platform.OS === "web") return undefined;
  Notifications.setNotificationHandler({
    handleNotification: async ({ request }) => {
      const show = request.content.data?.type === CHANNEL;
      return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
    },
  });

  let handled: string | undefined;
  const onResponse = (response: Notifications.NotificationResponse | null) => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = response.notification.request;
    const { data } = content;
    if (identifier === handled || data?.type !== CHANNEL || data.ownerId !== ownerId || typeof data.appointmentId !== "string") return;
    if (open(data.appointmentId)) {
      handled = identifier;
      Notifications.clearLastNotificationResponse();
    }
  };
  const subscription = Notifications.addNotificationResponseReceivedListener(onResponse);
  return {
    openLast: () => onResponse(Notifications.getLastNotificationResponse()),
    remove: () => { subscription.remove(); Notifications.setNotificationHandler(null); },
  };
}

onSessionReset(() => { void syncAppointmentReminders([], ""); });
