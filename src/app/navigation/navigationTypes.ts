import type { NavigatorScreenParams } from "@react-navigation/native";

/** Opened for unknown routes. `route` is the name that was requested (shown in development only). */
export type NotFoundParams = { route?: string } | undefined;

export type AuthStackParamList = {
  Welcome: undefined;
  Login: undefined;
  NotFound: NotFoundParams;
};

export type AppStackParamList = {
  MainTabs: NavigatorScreenParams<MainTabParamList> | undefined;
  Notifications: undefined;
  BookRekha: undefined;
  RekhaPayment: undefined;
  RekhaTracking: undefined;
  RekhaRating: undefined;
  Hospitals: undefined;
  ScanHome: undefined;
  ScanUpload: undefined;
  ScanConsent: undefined;
  ScanStatus: undefined;
  ScanReport: undefined;
  Vault: undefined;
  VaultRecord: undefined;
  Abha: undefined;
  Care: undefined;
  Symptoms: undefined;
  SOS: undefined;
  Reminders: undefined;
  Profile: undefined;
  Family: undefined;
  Privacy: undefined;
  Plans: undefined;
  Partner: undefined;
  RouteExplorer: undefined;
  NotFound: NotFoundParams;
};

export type MainTabParamList = {
  Home: undefined;
  ScanHome: undefined;
  Rekha: undefined;
  Vault: undefined;
  Profile: undefined;
};
