import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { LIVE_REFRESH_MS, usePatientScope } from "@/features/home/hooks/homeHooks";
import { useForegroundScreen } from "@/services/api/useAccountChanges";
import { rekhaService } from "@/features/rekha/services/rekhaService";
import type { RekhaBooking, RekhaBookingDraft } from "@/features/rekha/types/rekhaTypes";

const live = { refetchInterval: LIVE_REFRESH_MS, staleTime: 10_000 } as const;

export function useRekhaHospitals() {
  const foreground = useForegroundScreen();
  return useQuery({
    queryKey: ["rekha", "hospital-directory"],
    queryFn: ({ signal }) => rekhaService.hospitals(signal),
    enabled: foreground,
    refetchInterval: LIVE_REFRESH_MS * 2,
    staleTime: 15_000,
  });
}

export function useRekhaPricing() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "pricing"], queryFn: rekhaService.pricing, enabled, staleTime: 60_000 });
}

export function useRekhaPatients() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "patients"], queryFn: rekhaService.patients, enabled, staleTime: 60_000 });
}

export function useRekhaSlots(q: { hospitalId: string; date: string; department: string; duration: string }) {
  const { enabled, uid } = usePatientScope();
  const ready = enabled && !!q.hospitalId && !!q.date && !!q.department && !!q.duration;
  return useQuery({ queryKey: ["rekha", uid, "slots", q.hospitalId, q.date, q.department, q.duration], queryFn: () => rekhaService.slots(q), enabled: ready, ...live });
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
  return useQuery({ queryKey: ["rekha", uid, "booking", id], queryFn: () => rekhaService.booking(id as string), enabled: enabled && !!id, ...live });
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

export function useCreateRekhaBooking() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (draft: RekhaBookingDraft) => rekhaService.createBooking(draft),
    onSuccess: () => { void qc.invalidateQueries({ queryKey: ["rekha", uid] }); void qc.invalidateQueries({ queryKey: ["patient", uid, "rekha"] }); }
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
