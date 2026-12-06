import { useQuery } from "@tanstack/react-query";
import { usePatientScope, LIVE_REFRESH_MS } from "@/features/home/hooks/homeHooks";
import { scanService } from "@/features/scan/services/scanService";

const live = { refetchInterval: LIVE_REFRESH_MS, staleTime: 10_000 } as const;

export function useScanBootstrap() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "scan", "bootstrap"], queryFn: scanService.bootstrap, enabled, staleTime: 5 * 60_000 });
}

export function useScanCases() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "scan", "cases"], queryFn: scanService.cases, enabled, ...live });
}

export function useScanCase(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "scan", "case", id], queryFn: () => scanService.caseDetail(id as string), enabled: enabled && !!id, ...live });
}

export function useScanReport(id?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "scan", "report", id], queryFn: () => scanService.report(id as string), enabled: enabled && !!id, staleTime: 60_000 });
}
