import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { useAccountChanges, useForegroundApp } from "@/services/api/useAccountChanges";
import { toApiError } from "@/services/api/apiError";
import { rekhaChatService } from "../services/rekhaChatService";

const EVENTS = ["rekha:chat_message", "rekha:qr_updated", "rekha:status_update", "rekha:shift_handed_over"] as const;
export const rekhaChatKey = (uid: string, bookingId?: string) => ["rekha", uid, "chat", bookingId] as const;
export const isChatAccessError = (error: unknown) =>
  ["forbidden", "unauthorized", "not_found"].includes(toApiError(error).kind);

/** One account subscription for the patient navigator. Socket events only trigger authorized REST reads. */
export function useRekhaAccountUpdates(tokenRefreshedAt: number) {
  const { enabled, uid } = usePatientScope();
  const qc = useQueryClient();
  const foreground = useForegroundApp();
  useAccountChanges({
    active: enabled && foreground, userId: uid, events: EVENTS, updatedAt: tokenRefreshedAt,
    refresh: (payload, eventName) => {
      const value = payload as { bookingId?: unknown; booking?: unknown; message?: { booking?: unknown } } | undefined;
      const bookingId = value?.bookingId ?? value?.booking ?? value?.message?.booking;
      if (typeof bookingId === "string" && /^[a-f\d]{24}$/i.test(bookingId)) {
        const keys = eventName === "rekha:chat_message" || eventName === "rekha:qr_updated"
          ? ["chat"] : ["chat", "booking", "timeline", "code"];
        for (const key of keys) {
          void qc.invalidateQueries({ queryKey: ["rekha", uid, key, bookingId] });
        }
        void qc.invalidateQueries({ queryKey: ["rekha", uid, "bookings"] });
      } else if (payload === undefined) {
        void qc.invalidateQueries({ queryKey: ["rekha", uid] });
      }
    },
  });
}

export function useRekhaChat(bookingId: string | undefined, active: boolean) {
  const { enabled, uid } = usePatientScope();
  return useQuery({
    queryKey: rekhaChatKey(uid, bookingId),
    queryFn: ({ signal }) => rekhaChatService.page(bookingId!, signal),
    enabled: enabled && !!bookingId && active,
    retry: false,
    staleTime: 0,
    gcTime: 60_000,
    refetchOnWindowFocus: true,
    refetchInterval: (q) => active && !isChatAccessError(q.state.error) ? 12_000 : false,
  });
}

export function useRekhaChatHistory(bookingId: string, active: boolean) {
  const { enabled, uid } = usePatientScope();
  return useInfiniteQuery({
    queryKey: [...rekhaChatKey(uid, bookingId), "history"],
    queryFn: ({ signal, pageParam }) => rekhaChatService.page(bookingId, signal, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    enabled: enabled && active && !!bookingId,
    retry: false,
    staleTime: 0,
    gcTime: 60_000,
    refetchOnWindowFocus: true,
    refetchInterval: (q) => active && !isChatAccessError(q.state.error) ? 12_000 : false,
  });
}
