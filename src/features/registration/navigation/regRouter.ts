import { CommonActions, StackActions } from "@react-navigation/native";
import { navigationRef } from "@/app/navigation/navigationRef";
import { logger } from "@/security/logger";
import { LEGACY_PATH_TO_ROUTE } from "./registrationPaths";

/**
 * Small adapter so the registration screens (written for Expo Router: router.push("/doctor/basic-info"))
 * run on React Navigation without being rewritten. Every path is looked up in the registration
 * table; an unknown path is logged and ignored instead of crashing.
 *
 * Use it exactly like Expo Router's `router`:
 *   router.push("/create-account");  router.replace("/signin");  router.back();
 */
function resolve(path: string): string | undefined {
  const name = LEGACY_PATH_TO_ROUTE[path];
  if (!name) logger.warn("Unknown registration route", { path });
  return name;
}

export const router = {
  push(path: string, params?: object) {
    const name = resolve(path);
    if (!name || !navigationRef.isReady()) return;
    navigationRef.dispatch(StackActions.push(name, params));
  },

  replace(path: string, params?: object) {
    if (!navigationRef.isReady()) return;
    // Finishing a registration lands on the email sign-in with a clean back stack:
    // Welcome -> Login -> EmailSignIn. (Back never returns into a finished form.)
    if (path === "/signin") {
      navigationRef.dispatch(
        CommonActions.reset({ index: 2, routes: [{ name: "Welcome" }, { name: "Login" }, { name: "EmailSignIn" }] })
      );
      return;
    }
    const name = resolve(path);
    if (!name) return;
    navigationRef.dispatch(StackActions.replace(name, params));
  },

  back() {
    if (navigationRef.isReady() && navigationRef.canGoBack()) navigationRef.goBack();
  }
};
