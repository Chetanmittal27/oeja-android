import { createNavigationContainerRef } from "@react-navigation/native";

/**
 * One navigation ref for the whole app. AppNavigator attaches it to the NavigationContainer;
 * code that lives outside a screen (the registration router shim, the unhandled-action
 * safety net) uses it to navigate.
 */
export const navigationRef = createNavigationContainerRef<any>();
