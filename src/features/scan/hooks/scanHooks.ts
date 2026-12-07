import { useEffect } from "react";
import { AppState } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { usePatientScope, LIVE_REFRESH_MS } from "@/features/home/hooks/homeHooks";
import { scanService } from "@/features/scan/services/scanService";

function useScanPolling(active: boolean, refetch: () => unknown) {
  useEffect(() => {
    if (!active) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") void refetch();
    });
    return () => subscription.remove();
  }, [active, refetch]);
}

export function useScanBootstrap() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "scan", "bootstrap"], queryFn: scanService.bootstrap, enabled, staleTime: 5 * 60_000 });
}

export function useScanCases(needed = true) {
  const { enabled, uid } = usePatientScope();
  const focused = useIsFocused();
  const active = enabled && focused && needed;
  const query = useQuery({ queryKey: ["patient", uid, "scan", "cases"], queryFn: ({ signal }) => scanService.cases(signal),
    enabled: active, refetchInterval: active ? LIVE_REFRESH_MS : false, staleTime: 10_000 });
  useScanPolling(active, query.refetch);
  return query;
}

export function useScanCase(id?: string) {
  const { enabled, uid } = usePatientScope();
  const focused = useIsFocused();
  const active = enabled && focused && !!id;
  const query = useQuery({ queryKey: ["patient", uid, "scan", "case", id],
    queryFn: ({ signal }) => scanService.caseDetail(id!, signal), enabled: active, staleTime: 5000,
    refetchInterval: (query) => active && query.state.data?.stage !== "closed" && query.state.data?.status !== "delivered" ? LIVE_REFRESH_MS : false });
  useScanPolling(active, query.refetch);
  return query;
}

export function useScanReport(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "scan", "report", id], queryFn: () => scanService.report(id!), enabled: enabled && !!id,
    staleTime: 10_000, retry: false });
}
