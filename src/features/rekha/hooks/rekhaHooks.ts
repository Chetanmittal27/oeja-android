import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LIVE_REFRESH_MS, usePatientScope } from "@/features/home/hooks/homeHooks";
import { useForegroundScreen } from "@/services/api/useAccountChanges";
import { rekhaService } from "@/features/rekha/services/rekhaService";
import { useBookingStore } from "@/features/rekha/store/bookingStore";
import { buildBookingBody, isHourly, scheduleOf, validateAll } from "@/features/rekha/validation/rekhaValidation";
import { ApiError } from "@/services/api/apiError";
import type { RekhaBooking, RekhaBookingForm, RekhaServiceType, RekhaWorker } from "@/features/rekha/types/rekhaTypes";

const live = { refetchInterval: LIVE_REFRESH_MS, staleTime: 10_000 } as const;

const pricingKey = (uid: string) => ["rekha", uid, "pricing"] as const;
type SlotQuery = { hospitalId: string; date: string; department: string; duration: string };
const slotsKey = (uid: string, q: SlotQuery) => ["rekha", uid, "slots", q.hospitalId, q.date, q.department, q.duration] as const;
type EstimateParams = Parameters<typeof rekhaService.estimate>[0];
const estimateKey = (uid: string, p: EstimateParams) => ["rekha", uid, "estimate", p.date, p.slotStart, p.offsetMinutes, p.expectedHours, p.serviceType, p.addons.join(",")] as const;

/** `search` is sent to the backend (the only hospital filter it has); the previous list stays visible while a new search loads. */
export function useRekhaHospitals(search = "") {
  const { enabled, uid } = usePatientScope();
  const foreground = useForegroundScreen();
  return useQuery({
    queryKey: ["rekha", uid, "hospitals", search],
    queryFn: ({ signal }) => rekhaService.hospitals(search, signal),
    enabled: enabled && foreground,
    placeholderData: keepPreviousData,
    refetchInterval: LIVE_REFRESH_MS * 2,
    staleTime: 30_000
  });
}

export function useRekhaPricing() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: pricingKey(uid), queryFn: rekhaService.pricing, enabled, staleTime: 60_000 });
}

/** The estimate request for an hourly booking, or null when the form cannot be priced yet (or is a package booking). */
export function estimateParamsOf(f: RekhaBookingForm): EstimateParams | null {
  const schedule = scheduleOf(f);
  if (!isHourly(f) || !schedule || !(f.expectedHours >= 1 && f.expectedHours <= 24)) return null;
  return { date: schedule.date, slotStart: schedule.time, offsetMinutes: schedule.offsetMinutes, expectedHours: f.expectedHours, serviceType: f.serviceType, addons: [...new Set(f.addons.filter((a) => a !== f.serviceType))] };
}

export function useRekhaEstimate(params: EstimateParams | null) {
  const { enabled, uid } = usePatientScope();
  return useQuery({
    queryKey: params ? estimateKey(uid, params) : ["rekha", uid, "estimate", "none"],
    queryFn: () => rekhaService.estimate(params as EstimateParams),
    enabled: enabled && !!params,
    staleTime: 20_000,
    retry: false
  });
}

/** Approved workers the patient may prefer. Only fetched when the screen asks for them. */
export function useRekhaWorkers(serviceType: RekhaServiceType, on: boolean) {
  const { enabled, uid } = usePatientScope();
  return useQuery<RekhaWorker[]>({ queryKey: ["rekha", uid, "workers", serviceType], queryFn: () => rekhaService.workers(serviceType), enabled: enabled && on, staleTime: 30_000 });
}

export function useRekhaPatients() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "patients"], queryFn: rekhaService.patients, enabled, staleTime: 60_000 });
}

export function useRekhaSlots(q: SlotQuery) {
  const { enabled, uid } = usePatientScope();
  const ready = enabled && !!q.hospitalId && !!q.date && !!q.department && !!q.duration;
  return useQuery({ queryKey: slotsKey(uid, q), queryFn: () => rekhaService.slots(q), enabled: ready, ...live });
}

export function useRekhaBookings(on = true) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "bookings"], queryFn: rekhaService.bookings, enabled: enabled && on, ...live });
}

/** The booking a screen is about: the one passed in navigation, else the first of the patient's bookings that `pick` accepts. */
export function useTargetBookingId(paramId: string | undefined, pick: (b: RekhaBooking) => boolean) {
  const list = useRekhaBookings(!paramId);
  const id = paramId ?? list.data?.find(pick)?.id;
  return { id, loading: !paramId && list.isLoading, error: !paramId && list.isError, refetch: list.refetch };
}

export function useRekhaBooking(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({
    queryKey: ["rekha", uid, "booking", id],
    queryFn: () => rekhaService.booking(id as string),
    enabled: enabled && !!id,
    staleTime: 10_000,
    // A booking that is still being reserved or paid is watched closely; the others refresh at the usual pace.
    refetchInterval: (query) => {
      const b = query.state.data;
      return b?.status === "pending_payment" ? (b.expiresAt === null ? 2_000 : 10_000) : LIVE_REFRESH_MS;
    }
  });
}

export function useRekhaTimeline(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "timeline", id], queryFn: () => rekhaService.timeline(id as string), enabled: enabled && !!id, ...live });
}

export function useRekhaMeetingCode(id?: string, enabledExtra = true) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "code", id], queryFn: () => rekhaService.meetingCode(id as string), enabled: enabled && !!id && enabledExtra, ...live });
}

export function useRekhaPaymentStatus(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "payment", id], queryFn: () => rekhaService.paymentStatus(id as string), enabled: enabled && !!id, retry: false, ...live });
}

/** The patient's booking that is still waiting for payment and whose hold has not run out, if any. */
export function usePendingPaymentBooking() {
  const list = useRekhaBookings();
  const pending = list.data?.find((b) => b.status === "pending_payment" && b.expiresAt !== null && b.expiresAt > Date.now());
  return { booking: pending, loading: list.isLoading };
}

export function useCancelPendingBooking() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (id: string) => rekhaService.cancel(id),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["rekha", uid] }); void qc.invalidateQueries({ queryKey: ["patient", uid, "rekha"] }); }
  });
}

/** Why a booking was stopped before (or while) it was created. `step` is the wizard step to send the patient back to. */
export class BookingBlockedError extends Error {
  constructor(
    public readonly reason: "incomplete" | "price" | "slot" | "pending",
    message: string,
    public readonly step?: number,
    public readonly newPaise?: number
  ) {
    super(message);
    this.name = "BookingBlockedError";
  }
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const MAX_RESERVE_RETRIES = 6;

/**
 * Checks everything again right before creating the booking: the form, the slot (package) and the price. If the price the
 * patient saw is not the price the backend gives now, nothing is created; the patient confirms the new price first.
 * Then creates the booking with the stored idempotency key, waits out a "reserving" (202) answer with the same key, and
 * resets the key after a 409 exactly as the web app does.
 */
export function useSubmitBooking() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: async ({ form, quotedPaise }: { form: RekhaBookingForm; quotedPaise: number | null }): Promise<RekhaBooking> => {
      const problem = validateAll(form);
      if (problem) throw new BookingBlockedError("incomplete", problem.message, problem.step);

      let freshPaise: number | null;
      if (isHourly(form)) {
        const params = estimateParamsOf(form) as EstimateParams;
        const estimate = await qc.fetchQuery({ queryKey: estimateKey(uid, params), queryFn: () => rekhaService.estimate(params), staleTime: 0 });
        freshPaise = estimate.upfrontTotalPaise;
      } else {
        const q: SlotQuery = { hospitalId: form.hospital?.id ?? "", date: form.date, department: form.department, duration: form.duration };
        const slots = await qc.fetchQuery({ queryKey: slotsKey(uid, q), queryFn: () => rekhaService.slots(q), staleTime: 0 });
        if (!slots.some((s) => s.start === form.time && s.offsetMinutes === form.offsetMinutes && s.remaining > 0)) {
          throw new BookingBlockedError("slot", "That arrival time is no longer available. Please choose another time.", 2);
        }
        const pricing = await qc.fetchQuery({ queryKey: pricingKey(uid), queryFn: rekhaService.pricing, staleTime: 0 });
        freshPaise = form.duration === "half_day" ? pricing.halfPaise : pricing.fullPaise;
      }
      if (freshPaise === null) throw new BookingBlockedError("price", "The price is not available right now. Please try again in a moment.");
      if (quotedPaise === null || freshPaise !== quotedPaise) throw new BookingBlockedError("price", "The price has been updated. Please check it and confirm again.", undefined, freshPaise);

      const body = buildBookingBody(form);
      const store = useBookingStore.getState();
      const key = store.createKeyFor(JSON.stringify(body));
      try {
        let result = await rekhaService.createBooking(body, key);
        for (let i = 0; i < MAX_RESERVE_RETRIES && result.pending; i += 1) {
          await wait(result.retryAfterMs);
          result = await rekhaService.createBooking(body, key); // same key: returns the same booking, never a second one
        }
        if (result.pending) throw new BookingBlockedError("pending", "Your time is still being reserved. Tap confirm again in a moment; a second booking will not be created.");
        void qc.invalidateQueries({ queryKey: ["rekha", uid] });
        void qc.invalidateQueries({ queryKey: ["patient", uid, "rekha"] });
        return result.booking;
      } catch (error) {
        if (error instanceof ApiError && error.status === 409) {
          store.clearCreateKey();
          void qc.invalidateQueries({ queryKey: ["rekha", uid, "slots"] });
          if (/no longer available/i.test(error.message)) throw new BookingBlockedError("slot", "That arrival time was just taken. Please choose another time.", 2);
        }
        throw error;
      }
    }
  });
}

export function useRateRekhaBooking(id?: string) {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (v: { stars: number; tags: string[]; comment?: string }) => rekhaService.rate(id as string, v.stars, v.tags, v.comment),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["rekha", uid, "timeline", id] }); }
  });
}
