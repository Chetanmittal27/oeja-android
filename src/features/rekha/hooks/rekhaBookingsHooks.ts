import { useCallback, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useForegroundScreen } from "@/services/api/useAccountChanges";
import { categorize, ENDED_VISIT, rekhaBookingsService, type RkBooking } from "@/features/rekha/services/rekhaBookingsService";

/**
 * Polling cadence. There is one controlled polling loop per screen: it runs only while the screen is focused AND the app is in
 * the foreground (useForegroundScreen), and React Query stops the timer on unmount.
 */
const LIST_POLL_MS = 30_000;
const DETAIL_POLL_MS = 15_000;
export const LIVE_VISIT_POLL_MS = 12_000;

/** Refetch once when a screen comes back to the foreground (app resumed or screen refocused). */
function useRefetchOnForeground(foreground: boolean, refetch: () => unknown) {
  const was = useRef(foreground);
  useEffect(() => {
    if (foreground && !was.current) void refetch();
    was.current = foreground;
  }, [foreground, refetch]);
}

export function useMyBookings() {
  const { enabled, uid } = usePatientScope();
  const foreground = useForegroundScreen();
  const query = useQuery({ queryKey: ["rekha", uid, "my-bookings"], queryFn: rekhaBookingsService.list, enabled, staleTime: 10_000, refetchInterval: foreground ? LIST_POLL_MS : false });
  useRefetchOnForeground(foreground && enabled, query.refetch);
  return query;
}

export function useBookingDetail(id?: string) {
  const { enabled, uid } = usePatientScope();
  const foreground = useForegroundScreen();
  const query = useQuery({
    queryKey: ["rekha", uid, "booking-detail", id],
    queryFn: () => rekhaBookingsService.get(id as string),
    enabled: enabled && !!id,
    staleTime: 5_000,
    refetchInterval: foreground ? DETAIL_POLL_MS : false
  });
  useRefetchOnForeground(foreground && enabled && !!id, query.refetch);
  return query;
}

export function useBookingTimeline(id?: string, on = true) {
  const { enabled, uid } = usePatientScope();
  const foreground = useForegroundScreen();
  const query = useQuery({
    queryKey: ["rekha", uid, "booking-timeline", id],
    queryFn: () => rekhaBookingsService.timeline(id as string),
    enabled: enabled && !!id && on,
    staleTime: 5_000,
    refetchInterval: foreground ? DETAIL_POLL_MS : false
  });
  useRefetchOnForeground(foreground && enabled && !!id && on, query.refetch);
  return query;
}

/**
 * The meeting code is a secret shown only to the patient. It is read from the server each time (never generated here), kept
 * out of the shared cache after the screen closes (gcTime 0), and re-read whenever the visit status changes, so it refreshes
 * after the worker verifies it. `eligible` must already encode "confirmed + worker assigned".
 */
export function useMeetingCode(id: string | undefined, visitStatus: string, eligible: boolean) {
  const { enabled, uid } = usePatientScope();
  const foreground = useForegroundScreen();
  return useQuery({
    queryKey: ["rekha", uid, "meeting-code", id, visitStatus],
    queryFn: () => rekhaBookingsService.meetingCode(id as string),
    enabled: enabled && !!id && eligible && foreground,
    staleTime: 0,
    gcTime: 0,
    retry: false
  });
}

/** Booker-only on the backend: everyone else gets a 404, so a failure here simply hides the section. */
export function usePaymentStatus(id: string | undefined, on = true) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "payment-status", id], queryFn: () => rekhaBookingsService.paymentStatus(id as string), enabled: enabled && !!id && on, retry: false, staleTime: 10_000 });
}

export function usePatientNames() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "patient-names"], queryFn: rekhaBookingsService.patientNames, enabled, retry: false, staleTime: 5 * 60_000 });
}

export function useServicePrices() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "service-prices"], queryFn: rekhaBookingsService.servicePrices, enabled, staleTime: 60_000 });
}

export function useCancelBooking() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (id: string) => rekhaBookingsService.cancel(id),
    onSettled: () => Promise.all([
      qc.invalidateQueries({ queryKey: ["rekha", uid] }),
      qc.invalidateQueries({ queryKey: ["patient", uid, "rekha"] })
    ])
  });
}

/** The booking a screen is about: the id passed in navigation, else the newest booking whose visit is under way (else the soonest paid upcoming one). */
export function useTrackedBookingId(paramId?: string) {
  const list = useMyBookings();
  const fallback = !paramId ? pickTracked(list.data ?? []) : undefined;
  return { id: paramId ?? fallback?.id, resolving: !paramId && list.isLoading, failed: !paramId && list.isError, refetch: list.refetch };
}

function pickTracked(list: RkBooking[]): RkBooking | undefined {
  const now = Date.now();
  return (
    list.find((b) => categorize(b, now) === "active") ??
    list.filter((b) => b.status === "confirmed" && categorize(b, now) === "upcoming").sort((a, b) => (a.startsAt ?? Infinity) - (b.startsAt ?? Infinity))[0]
  );
}

/**
 * Live visit data for the tracking screen: booking (status + worker GPS) and timeline, polled together.
 *
 * Source today = polling (the backend has socket events rekha:status_update / rekha:location_update, but this app does not
 * subscribe to them yet). `refreshNow` is the single entry point: a future socket listener only has to call it (or write the
 * event payload into the query cache) when an event arrives; nothing else on the screen changes.
 * Polling stops when the screen loses focus, the app goes to the background, or the visit has ended.
 */
export function useLiveVisit(bookingId?: string) {
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const foreground = useForegroundScreen();

  const booking = useQuery({
    queryKey: ["rekha", uid, "booking-detail", bookingId],
    queryFn: () => rekhaBookingsService.get(bookingId as string),
    enabled: enabled && !!bookingId,
    staleTime: 0,
    refetchInterval: (q) => {
      const b = q.state.data as RkBooking | undefined;
      const over = !!b && (ENDED_VISIT.includes(b.visitStatus) || b.status !== "confirmed");
      return foreground && !over ? LIVE_VISIT_POLL_MS : false;
    }
  });
  const timeline = useQuery({
    queryKey: ["rekha", uid, "booking-timeline", bookingId],
    queryFn: () => rekhaBookingsService.timeline(bookingId as string),
    enabled: enabled && !!bookingId,
    staleTime: 0,
    refetchInterval: () => {
      const b = qc.getQueryData<RkBooking>(["rekha", uid, "booking-detail", bookingId]);
      const over = !!b && (ENDED_VISIT.includes(b.visitStatus) || b.status !== "confirmed");
      return foreground && !over ? LIVE_VISIT_POLL_MS : false;
    }
  });

  const { refetch: refetchBooking } = booking;
  const { refetch: refetchTimeline } = timeline;
  const refreshNow = useCallback(() => Promise.all([refetchBooking(), refetchTimeline()]), [refetchBooking, refetchTimeline]);
  useRefetchOnForeground(foreground && enabled && !!bookingId, refreshNow);

  return { booking, timeline, refreshNow, polling: foreground };
}
