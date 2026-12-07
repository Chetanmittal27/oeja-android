import { useNavigation } from "@react-navigation/native";
import { useAuthStore } from "@/features/auth/store/authStore";
import { stripUnsafeChars } from "@/security/sanitize";
import { logger } from "@/security/logger";
import { isKnownRoute, TAB_ROUTE_NAMES } from "./routes";

/**
 * Returns a function that opens a screen by name.
 * A name that does not exist (a typo, or a screen that is not built yet) opens the
 * NotFound screen instead of silently doing nothing.
 */
export function useOpenRoute() {
  const navigation = useNavigation<any>();
  const signOut = useAuthStore((state) => state.signOut);

  return (route?: string, params?: Record<string, unknown>) => {
    if (!route) return;
    if (route === "Welcome") {
      signOut();
      return;
    }
    // The Rekha tab opens the Rekha landing screen (a stack screen).
    if (route === "Rekha") route = "RekhaHome";

    if (!isKnownRoute(route)) {
      logger.warn("Unknown route requested", { requested: route });
      navigation.navigate("NotFound", { route: stripUnsafeChars(String(route)).slice(0, 60) });
      return;
    }

    if (TAB_ROUTE_NAMES.includes(route)) {
      navigation.navigate("MainTabs", { screen: route });
      return;
    }
    navigation.navigate(route, params);
  };
}
