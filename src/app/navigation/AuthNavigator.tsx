import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import type { AuthStackParamList } from "./navigationTypes";
import { WelcomeScreen } from "@/features/auth/screens/WelcomeScreen";
import { StaffOtpScreen } from "@/features/auth/screens/StaffOtpScreen";
import { NotFoundScreen } from "@/features/system/screens/NotFoundScreen";
import { RegistrationProviders } from "@/features/registration/context/RegistrationProviders";
import { REGISTRATION_ROUTES } from "@/features/registration/navigation/registrationRoutes";

const Stack = createNativeStackNavigator<AuthStackParamList>();

/**
 * Everything a signed-out person can see:
 *   Welcome (language) -> EmailSignIn            (email + password; staff continue to StaffOtp)
 *                      -> CreateAccount -> role wizards (doctor / partner / volunteer)
 * Registration screens come from the registration route table, so adding one is a single line there.
 */
export function AuthNavigator() {
  return (
    <RegistrationProviders>
      <Stack.Navigator initialRouteName="Welcome" screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
        <Stack.Screen name="Welcome" component={WelcomeScreen} />
        <Stack.Screen name="StaffOtp" component={StaffOtpScreen} />
        {REGISTRATION_ROUTES.map((route) => (
          <Stack.Screen key={route.name} name={route.name} component={route.component} />
        ))}
        <Stack.Screen name="NotFound" component={NotFoundScreen} />
      </Stack.Navigator>
    </RegistrationProviders>
  );
}
