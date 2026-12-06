// Must stay the first app imports: they make every <Text> / <TextInput> bilingual (English / हिंदी).
import "@/i18n/installI18n";
import "@/i18n/hiSystemStrings";
import "@/i18n/hiRegistrationStrings";
import "@/utils/installKeyboardNav";
import "@/utils/installResponsive";
import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { AppProviders } from "@/app/providers/AppProviders";
import { AppNavigator } from "@/app/navigation/AppNavigator";
import { AlertHost, installAlertShim } from "@/services/alerts/appAlert";
import { PrivacyCover } from "@/security/PrivacyCover";
import { useUiStore } from "@/store/uiStore";
import { useAuthStore } from "@/features/auth/store/authStore";

installAlertShim();

export default function App() {
  const hydrateLanguage = useUiStore((state) => state.hydrateLanguage);

  const restoreSession = useAuthStore((state) => state.restoreSession);

  useEffect(() => {
    hydrateLanguage();
  }, [hydrateLanguage]);

  // Check any saved sign-in once at startup (the navigator shows a loading view until it is answered).
  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  return (
    <AppProviders>
      <StatusBar style="dark" />
      <AppNavigator />
      <AlertHost />
      <PrivacyCover />
    </AppProviders>
  );
}
