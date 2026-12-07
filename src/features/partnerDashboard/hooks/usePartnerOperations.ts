import { useRef, useState } from "react";
import { Alert } from "react-native";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "@/features/auth/store/authStore";
import { toApiError } from "@/services/api/apiError";
import { useAccountChanges, useForegroundScreen } from "@/services/api/useAccountChanges";

export type PartnerWrite = (write: () => Promise<unknown>) => Promise<boolean>;

export function usePartnerOperations<T>(kind: "pharmacy" | "lab", load: (signal?: AbortSignal) => Promise<T>, enabled: boolean) {
  const userId = useAuthStore((state) => state.user?.id);
  const focused = useForegroundScreen();
  const active = enabled && !!userId && focused;
  const client = useQueryClient();
  const queryKey = [kind, userId] as const;
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => load(signal),
    enabled: active,
    staleTime: 0,
    refetchInterval: active ? 15_000 : false,
  });
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);

  useAccountChanges({
    active, userId, event: `${kind}.operations-changed`, updatedAt: query.dataUpdatedAt,
    refresh: () => { void client.invalidateQueries({ queryKey }, { cancelRefetch: false }); },
  });

  const run: PartnerWrite = async (write) => {
    if (pending.current || !userId) return false;
    const isCurrentUser = () => useAuthStore.getState().user?.id === userId;
    pending.current = true;
    setSaving(true);
    try {
      await write();
      return isCurrentUser();
    } catch (error) {
      if (isCurrentUser()) {
        const apiError = toApiError(error);
        const message = Object.values(apiError.fieldErrors ?? {})[0] ?? apiError.message;
        Alert.alert(`Couldn't save ${kind} changes`, message);
      }
      return false;
    } finally {
      if (isCurrentUser()) await client.invalidateQueries({ queryKey });
      pending.current = false;
      setSaving(false);
    }
  };

  return { query, saving, run };
}
