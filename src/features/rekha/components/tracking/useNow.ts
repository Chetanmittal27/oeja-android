import { useEffect, useState } from "react";

/** Re-renders every `everyMs` so "updated 3 min ago" text stays honest. It only refreshes labels; it never advances any status. */
export function useNow(everyMs = 20_000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), everyMs);
    return () => clearInterval(id);
  }, [everyMs]);
  return now;
}
