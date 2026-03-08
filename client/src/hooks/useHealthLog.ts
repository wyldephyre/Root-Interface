import { useState, useEffect, useCallback } from "react";
import { healthServiceClient } from "@jessica-interface/gen-client";
import { HealthEntry, StandardError } from "@jessica-interface/gen-shared";

interface HealthState {
  entries: HealthEntry[];
  loading: boolean;
  error: StandardError | null;
  submitting: boolean;
}

export function useHealthLog() {
  const [state, setState] = useState<HealthState>({
    entries: [],
    loading: true,
    error: null,
    submitting: false,
  });

  const fetchHistory = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await healthServiceClient.getHealthHistory({ days: 7 });
      setState((prev) => ({
        ...prev,
        entries: res.entries,
        loading: false,
        error: res.error?.success === false ? res.error : null,
      }));
    } catch {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: { success: false, errorCode: "UNKNOWN", errorMessage: "Failed to load health history.", cachedData: false, cacheTimestamp: "" },
      }));
    }
  }, []);

  useEffect(() => {
    fetchHistory();
    healthServiceClient.syncPendingHealth({}).catch(() => {});
  }, [fetchHistory]);

  const logEntry = useCallback(async (mood: number, energy: number, sleepHours: number, sleepQuality: number, notes: string) => {
    setState((prev) => ({ ...prev, submitting: true }));
    try {
      const res = await healthServiceClient.logHealthEntry({ mood, energy, sleepHours, sleepQuality, notes });
      if (res.error?.success === false) {
        setState((prev) => ({ ...prev, submitting: false }));
        return res.error;
      }
      await fetchHistory();
      setState((prev) => ({ ...prev, submitting: false }));
      return null;
    } catch {
      setState((prev) => ({ ...prev, submitting: false }));
      return { success: false, errorCode: "UNKNOWN", errorMessage: "Failed to log entry.", cachedData: false, cacheTimestamp: "" } as StandardError;
    }
  }, [fetchHistory]);

  return { ...state, logEntry, fetchHistory };
}
