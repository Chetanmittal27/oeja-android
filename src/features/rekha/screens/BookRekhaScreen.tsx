import React, { useCallback, useRef, useState } from "react";
import { BackHandler, Pressable, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { PrimaryButton, TopBar } from "@/components/kit/ScreenFrame";
import { BookingFrame, Notice } from "@/features/rekha/components/booking/BookingUi";
import { DetailsStep } from "@/features/rekha/components/booking/DetailsStep";
import { PatientStep } from "@/features/rekha/components/booking/PatientStep";
import { PendingBookingBanner } from "@/features/rekha/components/booking/PendingBookingBanner";
import { ReviewStep } from "@/features/rekha/components/booking/ReviewStep";
import { ScheduleStep } from "@/features/rekha/components/booking/ScheduleStep";
import { ServiceStep } from "@/features/rekha/components/booking/ServiceStep";
import { StepIndicator } from "@/features/rekha/components/booking/StepIndicator";
import { useBookingPrice } from "@/features/rekha/components/booking/useBookingPrice";
import { BookingBlockedError, usePendingPaymentBooking, useSubmitBooking } from "@/features/rekha/hooks/rekhaHooks";
import { rupees } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { scheduleOf, STEP_TITLES, validateStep } from "@/features/rekha/validation/rekhaValidation";
import { ApiError, getErrorMessage } from "@/services/api/apiError";
import { ui } from "@/theme/ui";

const LAST = STEP_TITLES.length - 1;
type Problem = { tone: "error" | "warn"; text: string };

export function BookRekhaScreen() {
  const navigation = useNavigation<any>();
  const form = useBookingStore();
  const { step, setStep } = form;
  const price = useBookingPrice(form);
  const pending = usePendingPaymentBooking();
  const submit = useSubmitBooking();
  const sending = useRef(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const goTo = useCallback((next: number) => { setProblem(null); setStep(next); }, [setStep]);

  const goBack = () => {
    if (step > 0) goTo(step - 1);
    else if (navigation.canGoBack()) navigation.goBack();
    else navigation.navigate("MainTabs");
  };

  // The phone's back button walks back through the steps; what was chosen stays in the store.
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      const current = useBookingStore.getState().step;
      if (current === 0) return false;
      goTo(current - 1);
      return true;
    });
    return () => sub.remove();
  }, [goTo]));

  const confirm = () => {
    if (sending.current) return; // a second tap while the first is running must not create a second request
    sending.current = true;
    setProblem(null);
    submit.mutate({ form, quotedPaise: price.payNowPaise }, {
      onSuccess: (booking) => navigation.navigate("RekhaPayment", { bookingId: booking.id }),
      onError: (error) => {
        if (error instanceof BookingBlockedError) {
          if (error.reason === "slot") form.set({ time: "", offsetMinutes: null });
          if (error.step !== undefined) setStep(error.step);
          const changed = error.newPaise !== undefined ? ` The price to pay now is ${rupees(error.newPaise)}.` : "";
          setProblem({ tone: error.reason === "price" || error.reason === "pending" ? "warn" : "error", text: `${error.message}${changed}` });
        } else if (error instanceof ApiError && /idempotency/i.test(error.message)) {
          setProblem({ tone: "error", text: "This request changed while it was being sent. Please confirm again." });
        } else {
          setProblem({ tone: "error", text: getErrorMessage(error) });
        }
      },
      onSettled: () => { sending.current = false; }
    });
  };

  const next = () => {
    const message = validateStep(step, form);
    if (message) return setProblem({ tone: "error", text: message });
    if (step < LAST) return goTo(step + 1);
    if (price.payNowPaise === null) return setProblem({ tone: "error", text: "The price is not available yet. Please wait a moment and try again." });
    confirm();
  };

  const showPrice = step >= 2;
  const blockedByPrice = step === LAST && (price.loading || price.payNowPaise === null);
  const needsHospital = form.serviceType === "hospital_visit" && !form.hospital && !form.manualHospital;
  const priceHint = needsHospital ? "Choose a hospital"
    : !form.duration ? "Choose a duration"
    : !scheduleOf(form) ? "Choose date and time"
    : "Price unavailable";

  return (
    <BookingFrame
      resetKey={step}
      header={<TopBar title="Book a Rekha" subtitle="Helper meets you at the hospital" onBack={goBack} />}
      footer={
        <>
          {problem ? <Notice tone={problem.tone}>{problem.text}</Notice> : null}
          <View style={s.bar}>
            {showPrice ? (
              <View style={s.price}>
                <Text style={s.priceLabel}>Pay now</Text>
                {price.payNowPaise !== null ? (
                  <>
                    <Text style={s.priceValue} accessibilityLiveRegion="polite">{rupees(price.payNowPaise)}</Text>
                    {price.estimatedFullPaise !== null ? <Text style={s.priceHint}>Est. total {rupees(price.estimatedFullPaise)}</Text> : null}
                  </>
                ) : price.error ? (
                  <Pressable accessibilityRole="button" onPress={price.refetch} style={s.retry}>
                    <Text style={s.retryText}>Retry price</Text>
                  </Pressable>
                ) : (
                  <Text style={s.priceHint} accessibilityLiveRegion="polite">{price.loading ? "Getting price…" : priceHint}</Text>
                )}
              </View>
            ) : null}
            <PrimaryButton
              title={submit.isPending ? "Booking…" : step === LAST ? "Confirm and pay" : "Continue"}
              onPress={next}
              disabled={submit.isPending || blockedByPrice}
              style={s.cta}
            />
          </View>
        </>
      }
    >
      <StepIndicator step={step} />
      {pending.booking ? <PendingBookingBanner booking={pending.booking} /> : null}
      {step === 0 ? <ServiceStep /> : null}
      {step === 1 ? <PatientStep /> : null}
      {step === 2 ? <ScheduleStep /> : null}
      {step === 3 ? <DetailsStep /> : null}
      {step === 4 ? <ReviewStep price={price} /> : null}
    </BookingFrame>
  );
}

const s = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", gap: 16 },
  price: { minWidth: 96 },
  priceLabel: { fontSize: 13.5, color: ui.textSoft, fontWeight: "600" },
  priceValue: { fontSize: 24, fontWeight: "800", color: ui.text },
  priceHint: { fontSize: 13, color: ui.textSoft },
  retry: { paddingVertical: 4 },
  retryText: { fontSize: 13, fontWeight: "700", color: ui.primary },
  cta: { flex: 1, height: 56 }
});
