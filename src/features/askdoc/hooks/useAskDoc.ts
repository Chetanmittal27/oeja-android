import { useEffect } from "react";
import { AppState } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { askDocService, type AskDocSession } from "../services/askDocService";

export const doctorKey = (session?: AskDocSession) => ["askdoc", session?.scope, "doctors"] as const;
export const checkoutKey = (session?: AskDocSession) => ["askdoc", session?.scope, "checkout"] as const;

export function useAskDoc(session: AskDocSession | undefined, enabled: boolean) {
  const focused = useIsFocused();
  const active = enabled && focused && !!session;
  const doctors = useQuery({
    queryKey: doctorKey(session), queryFn: ({ signal }) => askDocService.doctors(session!, signal),
    enabled: active, refetchInterval: active ? 15_000 : false, retry: false, gcTime: 0,
  });
  const checkout = useQuery({
    queryKey: checkoutKey(session), queryFn: ({ signal }) => askDocService.current(session!, signal),
    enabled: active, retry: false, gcTime: 0,
    refetchInterval: (query) => {
      const current = query.state.data?.checkout;
      if (!active || !current || current.status === "expired" || current.status === "cancelled") return false;
      if (current.status !== "confirmed") return 5_000;
      return !current.appointment || current.appointment.status === "Accepted" ? 15_000 : false;
    },
  });

  useEffect(() => {
    if (!active) return;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") { void doctors.refetch(); void checkout.refetch(); }
    });
    return () => subscription.remove();
  }, [active, checkout.refetch, doctors.refetch]);

  return { doctors, checkout };
}
