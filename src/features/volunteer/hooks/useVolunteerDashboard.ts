import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAccountChanges, useForegroundScreen } from "@/services/api/useAccountChanges";
import { volunteerService } from "../services/volunteerService";

const DASHBOARD_REFRESH_MS = 15_000;

export function useVolunteerDashboard(userId?: string) {
  const queryClient = useQueryClient();
  const focused = useForegroundScreen();
  const active = !!userId && focused;
  const key = ["volunteer", userId] as const;
  const refetchInterval = active ? DASHBOARD_REFRESH_MS : false;
  const profile = useQuery({
    queryKey: [...key, "profile"],
    queryFn: ({ signal }) => volunteerService.profile(signal),
    enabled: active,
    staleTime: 0,
    refetchInterval,
  });
  const assignments = useQuery({
    queryKey: [...key, "assignments"],
    queryFn: ({ signal }) => volunteerService.assignments(signal),
    enabled: active,
    staleTime: 0,
    refetchInterval,
  });

  useAccountChanges({
    active, userId, event: "volunteer.assignment-changed",
    updatedAt: Math.max(profile.dataUpdatedAt, assignments.dataUpdatedAt),
    refresh: () => { void queryClient.invalidateQueries({ queryKey: key }, { cancelRefetch: false }); },
  });

  return {
    profile,
    assignments,
    refresh: () => queryClient.invalidateQueries({ queryKey: key }),
  };
}
