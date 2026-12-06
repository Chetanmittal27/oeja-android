import { useCallback, useEffect, useRef, useState } from "react";
import { toApiError } from "@/services/api/apiError";

/** Loads data once, with loading / error / refresh state. Late results after unmount are dropped. */
export function useLoad<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  const load = useCallback(async () => {
    setError(null);
    try {
      const r = await fnRef.current();
      if (alive.current) setData(r);
    } catch (e) {
      if (alive.current) setError(toApiError(e).message);
    } finally {
      if (alive.current) { setLoading(false); setRefreshing(false); }
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void load();
    return () => { alive.current = false; };
  }, [load]);

  const refresh = useCallback(() => { setRefreshing(true); void load(); }, [load]);
  const retry = useCallback(() => { setLoading(true); void load(); }, [load]);
  return { data, setData, error, loading, refreshing, refresh, retry };
}
