import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { vaultService } from "@/features/vault/services/vaultService";

const live = { refetchInterval: 30_000, staleTime: 10_000 } as const;

export function useVaultOverview() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "vault", "overview"], queryFn: vaultService.overview, enabled, ...live });
}

/** `patientId` undefined means the signed-in patient's own Vault. */
export function useVaultRecords(patientId?: string) {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "vault", "records", patientId ?? "self"], queryFn: () => vaultService.records(patientId), enabled, ...live });
}

export function useVaultAccess() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "vault", "access"], queryFn: vaultService.access, enabled, ...live });
}

export function useAbdmStatus() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "vault", "abdm"], queryFn: vaultService.abdmStatus, enabled, ...live });
}

export function useRespondAccess() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: string; decision: "approve" | "deny"; scope?: string[]; days?: number }) => vaultService.respondAccess(id, payload),
    onSettled: () => qc.invalidateQueries({ queryKey: ["patient", uid, "vault", "access"] })
  });
}

export function useRevokeAccess() {
  const qc = useQueryClient();
  const { uid } = usePatientScope();
  return useMutation({
    mutationFn: (id: string) => vaultService.revokeAccess(id),
    onSettled: () => qc.invalidateQueries({ queryKey: ["patient", uid, "vault", "access"] })
  });
}
