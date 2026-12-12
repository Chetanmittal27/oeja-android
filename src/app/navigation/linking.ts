import { getStateFromPath, type LinkingOptions } from "@react-navigation/native";
import { REGISTRATION_ROUTES } from "@/features/registration/navigation/registrationRoutes";
import { ADMIN_ROUTES, STACK_ROUTES, TAB_ROUTE_PATHS } from "./routes";

/**
 * URL paths used on the web build (e.g. http://localhost:8081/hospitals).
 * Generated from the route registry, so a screen and its link can never drift apart.
 * Any address that matches nothing opens the NotFound screen ("*" must stay last).
 */
export const linking: LinkingOptions<any> = {
  prefixes: [],
  config: {
    screens: {
      VolunteerDashboard: "volunteer-dashboard",
      Welcome: "welcome",
      ...Object.fromEntries(REGISTRATION_ROUTES.map((route) => [route.name, route.path])),
      // Old mobile-login links (/login) now open email sign-in instead of NotFound.
      EmailSignIn: { path: "signin", alias: ["login"] },
      MainTabs: { path: "", screens: TAB_ROUTE_PATHS },
      ...Object.fromEntries(STACK_ROUTES.map((route) => [route.name, route.path])),
      NotFound: "*"
    }
  }
};

const adminPathConfig = {
  screens: Object.fromEntries(ADMIN_ROUTES.map(({ name, path, aliases }) => [name, { path, alias: aliases }])),
};

export const adminLinking: LinkingOptions<any> = {
  prefixes: [],
  config: adminPathConfig,
  getStateFromPath(path, config) {
    return getStateFromPath(path, config) ?? { routes: [{ name: "AdminHome" }] };
  },
};

export const authLinking: LinkingOptions<any> = {
  ...linking,
  getStateFromPath(path, config) {
    // A signed-out visit to a bookmarked admin URL should show the sign-in form.
    const adminRoute = getStateFromPath(path, adminPathConfig);
    return getStateFromPath(adminRoute ? "signin" : path, config);
  },
};
