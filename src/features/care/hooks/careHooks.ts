import { useQuery } from "@tanstack/react-query";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { careService } from "@/features/care/services/careService";

export function usePrescriptions() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "prescriptions"], queryFn: careService.prescriptions, enabled, staleTime: 60_000 });
}

export function useEmergencyCard() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "emergency-card"], queryFn: careService.emergencyCard, enabled, staleTime: 60_000 });
}
