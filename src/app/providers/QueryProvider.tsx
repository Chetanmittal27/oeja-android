import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { onSessionReset } from "@/store/sessionReset";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 30_000, refetchOnWindowFocus: false }
  }
});

// Cached server responses can contain personal data: drop them all when the user signs out.
onSessionReset(() => queryClient.clear());

export function QueryProvider({ children }: React.PropsWithChildren) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
