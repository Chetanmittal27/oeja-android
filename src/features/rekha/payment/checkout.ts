import { Platform } from "react-native";
import type { RazorpayCallback } from "@/features/rekha/types/rekhaTypes";

/**
 * The only file that knows how Razorpay Checkout is opened.
 *  - Expo Web: loads Razorpay's own checkout.js and opens it with the order the backend created. The key id comes from the
 *    backend order response (Razorpay's public id). No secret is ever present in the app.
 *  - Native (Android/iOS): no Razorpay native SDK is installed in this app, so checkout is unavailable. It reports that
 *    honestly and never simulates a payment.
 * Nothing here logs payment data.
 */

const SDK_URL = "https://checkout.razorpay.com/v1/checkout.js";

export interface CheckoutRequest {
  keyId: string;
  orderId: string;
  amountPaise: number;
  currency: string;
  description: string;
}

export type CheckoutResult =
  | { status: "success"; payment: RazorpayCallback }
  | { status: "dismissed" }
  | { status: "failed"; message: string }
  | { status: "unavailable"; message: string };

interface RazorpayInstance { open: () => void; on: (event: "payment.failed", handler: (response: { error?: { description?: string; reason?: string } }) => void) => void }
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;
type WebWindow = Window & { Razorpay?: RazorpayCtor };

export const NATIVE_CHECKOUT_MESSAGE =
  "Online payment is not available in the Android app yet because the secure Razorpay checkout is not installed in this build. Your booking is held; you can pay from the Oeja website while the hold lasts.";

/** True when this build can open a payment screen. */
export const isCheckoutAvailable = (): boolean => Platform.OS === "web" && typeof document !== "undefined";

let loading: Promise<boolean> | null = null;

function loadScript(): Promise<boolean> {
  const win = window as WebWindow;
  if (win.Razorpay) return Promise.resolve(true);
  if (loading) return loading;
  loading = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SDK_URL}"]`);
    const script = existing ?? Object.assign(document.createElement("script"), { src: SDK_URL, async: true });
    script.addEventListener("load", () => resolve(true));
    script.addEventListener("error", () => { script.remove(); resolve(false); });
    if (!existing) document.body.appendChild(script);
  }).finally(() => { loading = null; });
  return loading;
}

const isCallback = (v: unknown): v is RazorpayCallback => {
  const r = v as Partial<RazorpayCallback> | null;
  return !!r && typeof r.razorpay_order_id === "string" && typeof r.razorpay_payment_id === "string" && typeof r.razorpay_signature === "string"
    && !!r.razorpay_order_id && !!r.razorpay_payment_id && !!r.razorpay_signature;
};

export async function openCheckout(request: CheckoutRequest): Promise<CheckoutResult> {
  if (!isCheckoutAvailable()) return { status: "unavailable", message: NATIVE_CHECKOUT_MESSAGE };
  if (!(await loadScript())) {
    return { status: "unavailable", message: "The secure payment window could not be loaded. Check your internet connection and try again." };
  }
  const Razorpay = (window as WebWindow).Razorpay;
  if (!Razorpay) return { status: "unavailable", message: "The secure payment window could not be loaded. Please try again." };

  return new Promise<CheckoutResult>((resolve) => {
    let settled = false;
    let failure = ""; // Razorpay lets the customer retry inside the window, so a failure only counts if they then close it
    const finish = (result: CheckoutResult) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    try {
      const checkout = new Razorpay({
        key: request.keyId,
        order_id: request.orderId,
        amount: request.amountPaise,
        currency: request.currency,
        name: "Oeja SwasthSetu",
        description: request.description,
        handler: (response: unknown) =>
          finish(isCallback(response)
            ? { status: "success", payment: { razorpay_order_id: response.razorpay_order_id, razorpay_payment_id: response.razorpay_payment_id, razorpay_signature: response.razorpay_signature } }
            : { status: "failed", message: "The payment window returned an incomplete response. Please check your payment status before paying again." }),
        modal: { ondismiss: () => finish(failure ? { status: "failed", message: failure } : { status: "dismissed" }) }
      });
      checkout.on("payment.failed", (response) => { failure = response?.error?.description || response?.error?.reason || "The payment did not go through."; });
      checkout.open();
    } catch {
      finish({ status: "unavailable", message: "The secure payment window could not be opened. Please try again." });
    }
  });
}
