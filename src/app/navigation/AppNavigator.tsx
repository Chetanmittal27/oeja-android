import React from "react";
import { NavigationContainer, type NavigationAction } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { AppStackParamList } from "./navigationTypes";
import { useAuthStore } from "@/features/auth/store/authStore";
import { SessionStatusView } from "@/features/auth/components/SessionStatusView";
import { AdminHomeScreen } from "@/features/admin/screens/AdminHomeScreen";
import { AdminDoctorDetailScreen } from "@/features/admin/screens/AdminDoctorDetailScreen";
import { AdminPartnerDetailScreen } from "@/features/admin/screens/AdminPartnerDetailScreen";
import { DoctorDashboardScreen } from "@/features/doctor/screens/DoctorDashboardScreen";
import { PartnerDashboardScreen } from "@/features/partnerDashboard/screens/PartnerDashboardScreen";
import { VolunteerDashboardScreen } from "@/features/volunteer/screens/VolunteerDashboardScreen";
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

const staffScreenOptions = {
  headerShown: false,
  animation: "slide_from_right",
  contentStyle: { backgroundColor: colors.background }
} as const;

/** Volunteer: only their dashboard. No patient tabs or patient screens are registered, so none can be opened. */
function VolunteerNavigator() {
  return (
    <Stack.Navigator initialRouteName="VolunteerDashboard" screenOptions={staffScreenOptions}>
      <Stack.Screen name="VolunteerDashboard" component={VolunteerDashboardScreen} />
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

/** Admin: the tabbed portal (Dashboard, Doctors, Partners, Reports, Profile) plus the two review screens. No patient screens are registered. */
function AdminNavigator() {
  return (
    <Stack.Navigator initialRouteName="AdminHome" screenOptions={staffScreenOptions}>
      <Stack.Screen name="AdminHome" component={AdminHomeScreen} />
      <Stack.Screen name="AdminDoctorDetail" component={AdminDoctorDetailScreen} />
      <Stack.Screen name="AdminPartnerDetail" component={AdminPartnerDetailScreen} />
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

/** Doctor: the dashboard (home, schedule, patients, profile). No patient screens are registered. */
function DoctorNavigator() {
  return (
    <Stack.Navigator initialRouteName="DoctorDashboard" screenOptions={staffScreenOptions}>
      <Stack.Screen name="DoctorDashboard" component={DoctorDashboardScreen} />
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

/** Partner (hospital, clinic, pharmacy, chemist, lab, ambulance): the facility dashboard. No patient screens are registered. */
function PartnerNavigator() {
  return (
    <Stack.Navigator initialRouteName="PartnerDashboard" screenOptions={staffScreenOptions}>
      <Stack.Screen name="PartnerDashboard" component={PartnerDashboardScreen} />
      <Stack.Screen name="NotFound" component={NotFoundScreen} />
    </Stack.Navigator>
  );
}

function PatientNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="MainTabs"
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

/** Each role gets its own navigator, so a staff account can never reach Patient tabs or screens. */
function SignedInNavigator() {
  const role = useAuthStore((state) => state.user?.role);
  if (role === "volunteer") return <VolunteerNavigator />;
  if (role === "admin") return <AdminNavigator />;
  if (role === "doctor") return <DoctorNavigator />;
  if (role === "partner") return <PartnerNavigator />;
  return <PatientNavigator />;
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
  const authStatus = useAuthStore((state) => state.authStatus);
  const restoreError = useAuthStore((state) => state.restoreError);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const signOut = useAuthStore((state) => state.signOut);

  // Saved credentials are being checked: show a loading view instead of flashing the login screen.
  if (authStatus === "initializing") return <SessionStatusView />;
  if (authStatus === "restore_failed") {
    return <SessionStatusView error={restoreError} onRetry={() => void restoreSession()} onSignOut={signOut} />;
  }

  return (
    <NavigationContainer ref={navigationRef} linking={linking} onUnhandledAction={handleUnhandledAction}>
      {isAuthenticated ? <SignedInNavigator /> : <AuthNavigator />}
    </NavigationContainer>
  );
}
