import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useIsFocused } from "@react-navigation/native";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { rekhaVisitService, type ComplaintCategory, type QrAction } from "@/features/rekha/services/rekhaVisitService";

/** The chat has no socket client in this app, so it is polled; only while its screen is focused. */
export const CHAT_POLL_MS = 15_000;
const live = { staleTime: 10_000 } as const;

export function useVisitBooking(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "visit", "booking", id], queryFn: () => rekhaVisitService.booking(id as string), enabled: enabled && !!id, refetchInterval: 30_000, ...live });
}

export function useVisitTimelineExtras(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "visit", "timeline", id], queryFn: () => rekhaVisitService.timelineExtras(id as string), enabled: enabled && !!id, ...live });
}

export function useVisitChat(id?: string) {
  const { enabled, uid } = usePatientScope();
  const focused = useIsFocused();
  return useQuery({
    queryKey: ["rekha", uid, "visit", "chat", id],
    queryFn: ({ signal }) => rekhaVisitService.chat(id as string, signal),
    enabled: enabled && !!id,
    refetchInterval: focused ? CHAT_POLL_MS : false,
    ...live
  });
}

export function useSendChatText(id?: string) {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (text: string) => rekhaVisitService.sendText(id as string, text),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rekha", uid, "visit", "chat", id] })
  });
}

export function useMaskedCall(id?: string) {
  return useMutation({ mutationFn: () => rekhaVisitService.maskedCall(id as string) });
}

export function useQrAction(id?: string) {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (v: { messageId: string; action: QrAction; paidReference?: string; flagReason?: string }) =>
      rekhaVisitService.qrAction(id as string, v.messageId, v.action, v),
    onSettled: () => qc.invalidateQueries({ queryKey: ["rekha", uid, "visit", "chat", id] })
  });
}

export function useVisitShifts(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["rekha", uid, "visit", "shifts", id], queryFn: () => rekhaVisitService.shifts(id as string), enabled: enabled && !!id, refetchInterval: 20_000, ...live });
}

export function useReplacementCandidates(serviceType: string, helperId: string, on: boolean) {
  const { enabled, uid } = usePatientScope();
  return useQuery({
    queryKey: ["rekha", uid, "visit", "replacements", serviceType, helperId],
    queryFn: () => rekhaVisitService.replacementCandidates(serviceType, helperId),
    enabled: enabled && on,
    staleTime: 30_000
  });
}

function useRefreshVisit(id?: string) {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: ["rekha", uid, "visit"] }),
    qc.invalidateQueries({ queryKey: ["rekha", uid, "booking", id] }),
    qc.invalidateQueries({ queryKey: ["rekha", uid, "timeline", id] })
  ]);
}

export function useRequestReplacement(id?: string) {
  const refresh = useRefreshVisit(id);
  return useMutation({ mutationFn: (helperId: string) => rekhaVisitService.requestReplacement(id as string, helperId), onSuccess: refresh });
}

export function useHandover(id?: string) {
  const refresh = useRefreshVisit(id);
  return useMutation({
    mutationFn: (v: { family: boolean; notes: string }) => rekhaVisitService.handover(id as string, v.family, v.notes),
    onSuccess: refresh
  });
}

export function useRaiseEmergency(id?: string) {
  const refresh = useRefreshVisit(id);
  return useMutation({
    mutationFn: (v: { called: boolean; note: string }) => rekhaVisitService.emergency(id as string, v.called, v.note),
    onSuccess: refresh
  });
}

export function useSyncToVault(id?: string) {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  const refresh = useRefreshVisit(id);
  return useMutation({
    mutationFn: () => rekhaVisitService.syncToVault(id as string),
    onSuccess: async () => {
      await Promise.all([refresh(), qc.invalidateQueries({ queryKey: ["patient", uid, "vault"] })]);
    }
  });
}

export function useUploadVisitPhoto(id?: string) {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (file: { uri: string; name: string; mimeType?: string }) => rekhaVisitService.uploadVisitPhoto(id as string, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient", uid, "vault"] })
  });
}

export function useRateVisit(id?: string) {
  const refresh = useRefreshVisit(id);
  return useMutation({
    mutationFn: (v: { stars: number; tags: string[]; comment: string }) => rekhaVisitService.rate(id as string, v.stars, v.tags, v.comment),
    onSuccess: refresh
  });
}

export function useSubmitComplaint(id?: string) {
  return useMutation({ mutationFn: (v: { category: ComplaintCategory; description: string }) => rekhaVisitService.complaint(id as string, v.category, v.description) });
}
