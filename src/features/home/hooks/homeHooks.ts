import { useQuery } from "@tanstack/react-query";
import { demoNotifications } from "@/features/home/services/homeService";

export function useNotifications() {
  // The demo data keeps the screen usable before the backend is connected.
  return useQuery({ queryKey: ["notifications"], queryFn: async () => demoNotifications });
}
