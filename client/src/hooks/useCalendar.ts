import { useState, useEffect, useCallback, useRef } from "react";
import { calendarServiceClient } from "@jessica-interface/gen-client";
import { CalendarEvent, StandardError } from "@jessica-interface/gen-shared";

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

interface CalendarState {
  events: CalendarEvent[];
  loading: boolean;
  error: StandardError | null;
}

export function useCalendar() {
  const [state, setState] = useState<CalendarState>({
    events: [],
    loading: true,
    error: null,
  });
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await calendarServiceClient.getCalendarEvents({});
      setState({
        events: res.events,
        loading: false,
        error: res.error?.success === false ? res.error : null,
      });
    } catch {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: { success: false, errorCode: "UNKNOWN", errorMessage: "Failed to load calendar.", cachedData: false, cacheTimestamp: "" },
      }));
    }
  }, []);

  useEffect(() => {
    fetchEvents();
    intervalRef.current = setInterval(fetchEvents, REFRESH_INTERVAL_MS);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetchEvents]);

  return { ...state, refetch: fetchEvents };
}
