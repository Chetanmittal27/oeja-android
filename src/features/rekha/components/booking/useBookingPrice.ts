import { estimateParamsOf, useRekhaEstimate, useRekhaPricing } from "@/features/rekha/hooks/rekhaHooks";
import { isHourly } from "@/features/rekha/validation/rekhaValidation";
import type { RekhaBookingForm } from "@/features/rekha/types/rekhaTypes";

export interface PriceLine { label: string; paise: number }
export interface BookingPrice {
  loading: boolean;
  error: boolean;
  /** What is charged when the booking is confirmed, in paise. Null until the backend has priced this exact booking. */
  payNowPaise: number | null;
  lines: PriceLine[];
  /** Hourly only: the estimate for the whole booked time (the final bill depends on the actual time). */
  estimatedFullPaise: number | null;
  refetch: () => void;
}

/** The price of the booking being built, always from the backend: package prices from /rekha/pricing, hourly from /rekha/pricing/estimate. */
export function useBookingPrice(form: RekhaBookingForm): BookingPrice {
  const pricing = useRekhaPricing();
  const params = estimateParamsOf(form);
  const estimate = useRekhaEstimate(params);

  if (isHourly(form)) {
    const e = estimate.data;
    const lines: PriceLine[] = e
      ? [
          { label: `Rekha care (${e.upfrontHours} h charged now)`, paise: e.upfrontServiceFeePaise },
          ...e.addons.map((a) => ({ label: a.label.charAt(0).toUpperCase() + a.label.slice(1), paise: a.amountPaise })),
          ...(e.tripProtectionFeePaise > 0 ? [{ label: "Trip protection (accident and liability cover)", paise: e.tripProtectionFeePaise }] : [])
        ]
      : [];
    return {
      loading: !!params && estimate.isLoading,
      error: !!params && estimate.isError,
      payNowPaise: e?.upfrontTotalPaise ?? null,
      lines,
      estimatedFullPaise: e && e.estimatedFullTotalPaise !== e.upfrontTotalPaise ? e.estimatedFullTotalPaise : null,
      refetch: () => void estimate.refetch()
    };
  }

  const paise = form.duration === "half_day" ? pricing.data?.halfPaise : form.duration === "full_day" ? pricing.data?.fullPaise : null;
  const label = form.hospital?.durations.find((d) => d.code === form.duration)?.label ?? "Hospital visit";
  return {
    loading: !!form.duration && pricing.isLoading,
    error: !!form.duration && pricing.isError,
    payNowPaise: paise ?? null,
    lines: paise != null ? [{ label, paise }] : [],
    estimatedFullPaise: null,
    refetch: () => void pricing.refetch()
  };
}
