/**
 * Values in EXPO_PUBLIC_* are bundled into the app and are NOT secret.
 * Private credentials must stay on the backend.
 */
const flag = (value?: string) => value === "true";

/** Only https endpoints are accepted (plain http is allowed for localhost while developing). */
function safeApiUrl(raw?: string): string {
  const url = (raw ?? "").trim().replace(/\/+$/, "");
  const withApiPath = url.endsWith("/api") ? url : `${url}/api`;
  if (url.startsWith("https://")) return withApiPath;
  if (__DEV__ && /^http:\/\/(localhost|127\.0\.0\.1|10\.0\.2\.2)(:\d+)?/.test(url)) return withApiPath;
  return "";
}

export const env = {
  apiBaseUrl: safeApiUrl(process.env.EXPO_PUBLIC_API_BASE_URL),

  /**
   * The fake OTP login only works in development builds, or in a preview build where
   * EXPO_PUBLIC_ENABLE_DEMO_AUTH=true is set on purpose (see eas.json). A production
   * build never accepts the demo code.
   */
  demoAuthEnabled: __DEV__ || flag(process.env.EXPO_PUBLIC_ENABLE_DEMO_AUTH),

  /** Simulated Razorpay checkout (nothing is charged). Development builds, or previews with EXPO_PUBLIC_ENABLE_DEMO_PAYMENTS=true. */
  demoPaymentsEnabled: __DEV__ || flag(process.env.EXPO_PUBLIC_ENABLE_DEMO_PAYMENTS),

  /** Development only: skips the login screens so you can open any URL directly. */
  skipLogin: __DEV__ && flag(process.env.EXPO_PUBLIC_SKIP_LOGIN),

  /** The Route Explorer is a developer tool; it is not registered in production builds. */
  routeExplorerEnabled: __DEV__ || flag(process.env.EXPO_PUBLIC_ENABLE_ROUTE_EXPLORER)
} as const;
