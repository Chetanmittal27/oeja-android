import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { isCheckoutAvailable, NATIVE_CHECKOUT_MESSAGE, openCheckout } from "@/features/rekha/payment/checkout";
import { rekhaService } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import type { RazorpayCallback, RekhaBooking, RekhaPaymentState } from "@/features/rekha/types/rekhaTypes";
import { ApiError, getErrorMessage } from "@/services/api/apiError";

/**
 * idle        ready to pay
 * working     creating the payment order
 * checkout    the payment window is open
 * confirming  waiting for the backend to confirm (verify call and status polling)
 * confirmed   the backend says the booking is confirmed: the ONLY state that leads to the success screen
 * cancelled   the payment window was closed without paying
 * failed      the payment did not go through
 * blocked     paying is impossible right now (not configured, not available in this build); `message` says why
 * provider_unavailable   Razorpay is not configured on the backend
 * closed      the booking can no longer be paid (expired or cancelled)
 */
export type PaymentPhase = "idle" | "working" | "checkout" | "confirming" | "confirmed" | "cancelled" | "failed" | "blocked" | "provider_unavailable" | "closed";

const POLL_ATTEMPTS = 8;
const POLL_MS = 1500;
const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const DEAD = ["cancelled", "expired", "unfulfilled"];
/** Payment states that mean money may already have moved or an attempt is still being settled: never open a second checkout. */
const SETTLING = ["captured", "authorized", "reconciliation_required", "order_pending"];

type Settled = "confirmed" | "closed" | "closed_paid" | "pending";

const moneyMoved = (s: RekhaPaymentState) => s.payments.some((p) => p.captureState === "captured" || p.capturedAmountPaise > 0);
const isSettling = (s: RekhaPaymentState) => { const p = s.payments[0]; return !!p && (SETTLING.includes(p.state) || p.captureState === "captured" || p.captureState === "authorized"); };

export function usePaymentFlow(bookingId: string, booking: RekhaBooking | undefined, refetchBooking: () => Promise<unknown>) {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  const [phase, setPhase] = useState<PaymentPhase>("idle");
  const [message, setMessage] = useState("");
  const [canRetryVerify, setCanRetryVerify] = useState(false);
  const alive = useRef(true);
  const busy = useRef(false);
  const unverified = useRef<RazorpayCallback | null>(null);
  const recovered = useRef(false);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const show = useCallback((next: PaymentPhase, text = "") => { if (alive.current) { setPhase(next); setMessage(text); } }, []);

  const finishConfirmed = useCallback(async () => {
    const store = useBookingStore.getState();
    store.forgetOrderKey(bookingId);
    store.clearCreateKey();
    store.resetForm();
    await Promise.all([qc.invalidateQueries({ queryKey: ["rekha", uid] }), qc.invalidateQueries({ queryKey: ["patient", uid, "rekha"] })]);
    show("confirmed");
  }, [bookingId, qc, show, uid]);

  /** Asks the backend until it says confirmed or closed (the webhook may land a moment after the browser callback). */
  const settle = useCallback(async (attempts = POLL_ATTEMPTS): Promise<Settled> => {
    let paid = false;
    for (let i = 0; i < attempts && alive.current; i += 1) {
      try {
        const status = await rekhaService.paymentStatus(bookingId);
        paid = paid || moneyMoved(status);
        if (status.bookingStatus === "confirmed") return "confirmed";
        if (DEAD.includes(status.bookingStatus)) return paid ? "closed_paid" : "closed";
      } catch {
        // Temporary: keep asking. The result is "pending", never a guess.
      }
      if (i < attempts - 1) await wait(POLL_MS);
    }
    return "pending";
  }, [bookingId]);

  const handleSettled = useCallback(async (result: Settled) => {
    if (result === "confirmed") return finishConfirmed();
    void refetchBooking();
    if (result === "closed_paid") show("closed", "Your payment was received, but this booking could not be confirmed because its hold ended. Any payment taken after that is refunded in full; please contact Oeja support if you do not see the refund.");
    else if (result === "closed") show("closed", "This booking is no longer open for payment. Please book again.");
    else show("confirming", "We have not received the confirmation yet. Please do not pay again. Tap \"Check payment status\" in a moment.");
  }, [finishConfirmed, refetchBooking, show]);

  const confirmWithBackend = useCallback(async (callback: RazorpayCallback | null) => {
    show("confirming", "Confirming your payment with the bank. Please keep this screen open.");
    if (callback) {
      try {
        await rekhaService.verifyPayment(bookingId, callback);
        unverified.current = null;
        if (alive.current) setCanRetryVerify(false);
      } catch (error) {
        // Verification may have succeeded without us hearing back, and the webhook can still confirm it. Ask the backend.
        unverified.current = callback;
        if (alive.current) setCanRetryVerify(!(error instanceof ApiError && error.status === 400));
      }
    }
    await handleSettled(await settle());
  }, [bookingId, handleSettled, settle, show]);

  /** Opens the payment window for this booking and follows the payment to a backend-confirmed result. */
  const pay = useCallback(async () => {
    if (busy.current || !booking) return;
    if (booking.status !== "pending_payment") { void refetchBooking(); return; }
    if (booking.expiresAt === null || booking.expiresAt <= Date.now()) { show("closed", "The 10-minute hold on this booking has ended. Please book again."); void refetchBooking(); return; }
    if (booking.totalPaise === null) { show("blocked", "The amount for this booking is not available. Please try again shortly."); return; }
    if (!isCheckoutAvailable()) { show("blocked", NATIVE_CHECKOUT_MESSAGE); return; }
    busy.current = true;
    try {
      show("working");
      // An earlier attempt may have been paid (browser closed, no answer). Never open a second checkout over it.
      try {
        const status = await rekhaService.paymentStatus(bookingId);
        if (status.bookingStatus === "confirmed") return await finishConfirmed();
        if (isSettling(status)) return await confirmWithBackend(null);
      } catch {
        // Status unavailable: the order call below decides.
      }

      let order;
      try {
        order = await rekhaService.createPaymentOrder(bookingId, useBookingStore.getState().orderKeyFor(bookingId));
      } catch (error) {
        if (error instanceof ApiError) {
          if (error.status === 503) {
            if (error.code === "REKHA_PAYMENT_PROVIDER_NOT_READY") {
              return show("provider_unavailable", "Razorpay is not configured on this server. Your booking is still held and no payment was taken.");
            }
            return show("blocked", "Payments are temporarily unavailable on the server. Please try again in a few minutes.");
          }
          if (error.status === 404) return show("blocked", "Only the person who made this booking can pay for it.");
          if (error.status === 409) {
            if (error.code === "BOOKING_NOT_PAYABLE" || error.code === "BOOKING_PRICE_INVALID") { void refetchBooking(); return show("closed", "This booking can no longer be paid. It may have expired."); }
            return await confirmWithBackend(null); // an attempt already exists or is being set up: follow it instead of starting another
          }
          if (error.status && error.status >= 500) return show("failed", "The payment could not be started. Please try again in a moment. You will not be charged twice.");
        }
        return show("failed", getErrorMessage(error));
      }

      if (order.amountPaise !== booking.totalPaise || order.currency !== "INR") {
        return show("blocked", "The payment amount does not match this booking, so it was not started. Please refresh and try again.");
      }

      show("checkout");
      const result = await openCheckout({ keyId: order.keyId, orderId: order.orderId, amountPaise: order.amountPaise, currency: order.currency, description: "Oeja Rekha hospital companion" });
      if (result.status === "unavailable") return show("blocked", result.message);
      if (result.status === "success") return await confirmWithBackend(result.payment);

      // Closed or failed: a payment may still have gone through in the window, so look before reporting.
      const settled = await settle(2);
      if (settled !== "pending") return await handleSettled(settled);
      if (result.status === "dismissed") show("cancelled", "Payment was not completed. Your booking is still held; you can pay again until the timer ends.");
      else show("failed", `${result.message} You can try again until the timer ends.`);
    } finally {
      busy.current = false;
    }
  }, [booking, bookingId, confirmWithBackend, finishConfirmed, handleSettled, refetchBooking, settle, show]);

  const recheck = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      if (unverified.current) return await confirmWithBackend(unverified.current);
      show("confirming", "Checking your payment status…");
      await handleSettled(await settle());
    } finally {
      busy.current = false;
    }
  }, [confirmWithBackend, handleSettled, settle, show]);

  // Coming back to a booking whose payment may already have been made: follow it instead of showing "Pay".
  useEffect(() => {
    if (recovered.current || !booking || booking.status !== "pending_payment") return;
    recovered.current = true;
    void (async () => {
      try {
        const status = await rekhaService.paymentStatus(bookingId);
        if (status.bookingStatus === "confirmed") return void (await finishConfirmed());
        if (isSettling(status) && !busy.current) {
          busy.current = true;
          try { await confirmWithBackend(null); } finally { busy.current = false; }
        }
      } catch {
        // Payment status is only available to the booker and when payments are set up; the Pay button explains the rest.
      }
    })();
  }, [booking, bookingId, confirmWithBackend, finishConfirmed]);

  return { phase, message, pay, recheck, canRetryVerify };
}
