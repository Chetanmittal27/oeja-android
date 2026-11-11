/**
 * Single table of every registration screen: its route name, the legacy Expo-Router path it
 * used to have (so the ported screens keep working unchanged) and its web URL.
 * Components are attached in registrationRoutes.tsx; keeping them apart avoids an import cycle
 * (screens -> regRouter -> this file).
 */
export const REGISTRATION_TABLE = [
  { name: "CreateAccount", legacy: "/create-account", path: "register" },
  { name: "EmailSignIn", legacy: "/signin", path: "signin" }
] as const;

export type RegistrationRouteName = (typeof REGISTRATION_TABLE)[number]["name"];

/** Auth-stack screens that are not part of the registration table. */
export const EXTRA_LEGACY_PATHS = { "/login": "Login" } as const;

export const LEGACY_PATH_TO_ROUTE: Record<string, string> = {
  ...Object.fromEntries(REGISTRATION_TABLE.map((row) => [row.legacy, row.name])),
  ...EXTRA_LEGACY_PATHS
};
