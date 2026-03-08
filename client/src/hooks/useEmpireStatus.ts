import { useState, useEffect, useCallback, useRef } from "react";
import { empireStatusServiceClient } from "@jessica-interface/gen-client";
import { EmpireLayerStatus, StandardError } from "@jessica-interface/gen-shared";

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

interface EmpireStatusState {
  layers: EmpireLayerStatus[];
  loading: boolean;
  error: StandardError | null;
}

export function useEmpireStatus() {
  const [state, setState] = useState<EmpireStatusState>({
    layers: [],
    loading: true,
    error: null,
  });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetch = useCallback(async (forceRefresh = false) => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const res = forceRefresh
        ? await empireStatusServiceClient.refreshEmpireStatus({})
        : await empireStatusServiceClient.getEmpireStatus({});
      setState({
        layers: res.layers,
        loading: false,
        error: res.error?.success === false ? res.error : null,
      });
    } catch {
      setState((prev) => ({ ...prev, loading: false, error: { success: false, errorCode: "UNKNOWN", errorMessage: "Failed to reach server.", cachedData: false, cacheTimestamp: "" } }));
    }
  }, []);

  useEffect(() => {
    fetch();
    intervalRef.current = setInterval(() => fetch(), REFRESH_INTERVAL_MS);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetch]);

  const refresh = useCallback(() => fetch(true), [fetch]);

  return { ...state, refresh };
}
