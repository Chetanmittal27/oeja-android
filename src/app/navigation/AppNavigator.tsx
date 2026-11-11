import React from "react";
import { NavigationContainer, type NavigationAction } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { AppStackParamList } from "./navigationTypes";
import { useAuthStore } from "@/features/auth/store/authStore";
import { NotFoundScreen } from "@/features/system/screens/NotFoundScreen";
import { stripUnsafeChars } from "@/security/sanitize";
import { logger } from "@/security/logger";
import { colors } from "@/theme/colors";
import { navigationRef } from "./navigationRef";
import { AuthNavigator } from "./AuthNavigator";
import { MainTabNavigator } from "./MainTabNavigator";
import { linking } from "./linking";
import { STACK_ROUTES } from "./routes";

const Stack = createNativeStackNavigator<AppStackParamList>();

function SignedInNavigator() {
  // A volunteer who just registered (or signs in later) starts on the operations dashboard.
  const role = useAuthStore((state) => state.user?.role);
  return (
    <Stack.Navigator
      initialRouteName={role === "volunteer" ? "VolunteerDashboard" : "MainTabs"}
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
        contentStyle: { backgroundColor: colors.background }
      }}
    >
      <Stack.Screen name="MainTabs" component={MainTabNavigator} />
      {STACK_ROUTES.map((route) => (
        <Stack.Screen key={route.name} name={route.name} component={route.component} />
      ))}
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

/** Safety net: any navigate("Something") that matches no screen opens NotFound instead of failing silently. */
function handleUnhandledAction(action: NavigationAction) {
  const attempted = (action.payload as { name?: unknown } | undefined)?.name;
  if (attempted === "NotFound" || !navigationRef.isReady()) return;
  logger.warn("Unhandled navigation action", { type: action.type, attempted });
  navigationRef.navigate("NotFound", {
    route: typeof attempted === "string" ? stripUnsafeChars(attempted).slice(0, 60) : undefined
  });
}

export function AppNavigator() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  return (
    <NavigationContainer ref={navigationRef} linking={linking} onUnhandledAction={handleUnhandledAction}>
      {isAuthenticated ? <SignedInNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
