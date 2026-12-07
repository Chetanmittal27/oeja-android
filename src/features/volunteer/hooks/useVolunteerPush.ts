import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import type { DevicePushToken, NotificationResponse } from "expo-notifications";
import { useAuthStore } from "@/features/auth/store/authStore";
import { volunteerService } from "../services/volunteerService";

const CHANNEL_ID = "volunteer-dispatch";
const supported = Platform.OS !== "web" && Constants.executionEnvironment !== ExecutionEnvironment.StoreClient;
const projectId = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId
  ?? process.env.EXPO_PUBLIC_EAS_PROJECT_ID;
const isDispatch = (data?: Record<string, unknown>) => data?.type === CHANNEL_ID;

type PushStatus = "checking" | "permission" | "blocked" | "enabled" | "unavailable" | "error";

export function useVolunteerPush(userId: string | undefined, onOfferTap: () => void) {
  const configured = supported && typeof projectId === "string" && !!projectId;
  const [status, setStatus] = useState<PushStatus>(configured ? "checking" : "unavailable");
  const syncInProgress = useRef(false);
  const wasRegistered = useRef(false);
  const onOfferTapRef = useRef(onOfferTap);
  onOfferTapRef.current = onOfferTap;

  const sync = useCallback(async (askPermission: boolean, devicePushToken?: DevicePushToken) => {
    if (!configured || !userId || syncInProgress.current) return;
    const isCurrentUser = () => useAuthStore.getState().user?.id === userId;
    syncInProgress.current = true;
    if (askPermission) setStatus("checking");
    try {
      const notifications = await import("expo-notifications");
      let channelBlocked = false;
      if (Platform.OS === "android") {
        const channel = await notifications.setNotificationChannelAsync(CHANNEL_ID, {
          name: "Volunteer emergency offers",
          importance: notifications.AndroidImportance.HIGH,
          sound: "default",
        });
        channelBlocked = channel?.importance === notifications.AndroidImportance.NONE;
      }

      let permission = await notifications.getPermissionsAsync();
      if (!channelBlocked && !permission.granted && askPermission && permission.canAskAgain) {
        permission = await notifications.requestPermissionsAsync();
      }
      if (!isCurrentUser()) return;
      if (channelBlocked || !permission.granted) {
        if (wasRegistered.current) {
          await volunteerService.registerPushDevice(null);
          wasRegistered.current = false;
        }
        setStatus(!channelBlocked && permission.canAskAgain ? "permission" : "blocked");
        return;
      }
      if (!askPermission && !devicePushToken && wasRegistered.current) return;

      const token = await notifications.getExpoPushTokenAsync({ projectId, devicePushToken });
      if (!isCurrentUser()) return;
      await volunteerService.registerPushDevice(token.data);
      wasRegistered.current = true;
      if (isCurrentUser()) setStatus("enabled");
    } catch {
      if (isCurrentUser()) setStatus("error");
    } finally {
      syncInProgress.current = false;
    }
  }, [configured, userId]);

  useEffect(() => {
    if (!configured || !userId) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;

    const setup = async () => {
      const notifications = await import("expo-notifications");
      if (!active) return;

      notifications.setNotificationHandler({
        handleNotification: async ({ request }) => {
          const show = isDispatch(request.content.data);
          return { shouldShowBanner: show, shouldShowList: show, shouldPlaySound: show, shouldSetBadge: false };
        },
      });

      const onResponse = (response: NotificationResponse | null) => {
        if (!isDispatch(response?.notification.request.content.data)) return;
        if (useAuthStore.getState().user?.id !== userId) return;
        notifications.clearLastNotificationResponse();
        onOfferTapRef.current();
      };
      const responseSubscription = notifications.addNotificationResponseReceivedListener(onResponse);
      const tokenSubscription = notifications.addPushTokenListener((token) => void sync(false, token));
      const foregroundSubscription = AppState.addEventListener("change", (state) => {
        if (state === "active") void sync(false);
      });
      unsubscribe = () => {
        responseSubscription.remove();
        tokenSubscription.remove();
        foregroundSubscription.remove();
        notifications.setNotificationHandler(null);
      };
      onResponse(notifications.getLastNotificationResponse());
      void sync(false);
    };

    void setup().catch(() => {
      if (active) setStatus("error");
    });
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [configured, sync, userId]);

  return {
    status,
    enable: () => {
      if (status === "blocked") return Linking.openSettings().catch(() => setStatus("error"));
      return sync(true);
    },
  };
}
