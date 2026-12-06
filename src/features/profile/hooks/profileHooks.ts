import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePatientScope } from "@/features/home/hooks/homeHooks";
import { profileService, type AccessFlags, type ProfileEdit } from "@/features/profile/services/profileService";

export function useFullProfile() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "profile-full"], queryFn: profileService.profile, enabled, staleTime: 60_000 });
}

export function useUpdateProfile() {
  const { uid } = usePatientScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (edit: ProfileEdit) => profileService.updateProfile(edit),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient", uid, "profile-full"] })
  });
}

export function useFamilyAccess() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "family-access"], queryFn: profileService.familyAccess, enabled, staleTime: 30_000 });
}

export function useSharedWithMe() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "shared-with-me"], queryFn: profileService.sharedWithMe, enabled, staleTime: 30_000 });
}

export function useGrantAccess() {
  const { uid } = usePatientScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { email: string; flags: AccessFlags }) => profileService.grantAccess(v.email, v.flags),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient", uid, "family-access"] })
  });
}

export function useRevokeAccess() {
  const { uid } = usePatientScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (accessId: string) => profileService.revokeAccess(accessId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["patient", uid, "family-access"] })
  });
}

export function usePlans() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "plans"], queryFn: profileService.plans, enabled, staleTime: 60_000 });
}

export function useConsents() {
  const { enabled, uid } = usePatientScope();
  return useQuery({ queryKey: ["patient", uid, "consents"], queryFn: profileService.consents, enabled, staleTime: 30_000 });
}

export function useSetConsent() {
  const { uid } = usePatientScope();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { purpose: string; granted: boolean }) => profileService.setConsent(v.purpose, v.granted),
    onSuccess: (consents) => qc.setQueryData(["patient", uid, "consents"], consents)
  });
}
