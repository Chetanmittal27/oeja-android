// Must stay the first app imports: they make every <Text> / <TextInput> bilingual (English / हिंदी).
import "@/i18n/installI18n";
import "@/i18n/hiSystemStrings";
import "@/i18n/hiRegistrationStrings";
import React, { useEffect } from "react";
import { StatusBar } from "expo-status-bar";
import { AppProviders } from "@/app/providers/AppProviders";
import { AppNavigator } from "@/app/navigation/AppNavigator";
import { AlertHost, installAlertShim } from "@/services/alerts/appAlert";
import { PrivacyCover } from "@/security/PrivacyCover";
import { useUiStore } from "@/store/uiStore";

installAlertShim();

export default function App() {
  const hydrateLanguage = useUiStore((state) => state.hydrateLanguage);

  useEffect(() => {
    hydrateLanguage();
  }, [hydrateLanguage]);

  return (
    <AppProviders>
      <StatusBar style="dark" />
      <AppNavigator />
      <AlertHost />
      <PrivacyCover />
    </AppProviders>
  );
}
