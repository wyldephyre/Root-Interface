import { Client, rootServer } from "@rootsdk/server-app";
import { CalendarServiceBase } from "@jessica-interface/gen-server";
import {
  GetCalendarEventsRequest,
  CalendarEventsResponse,
  CalendarEvent,
  StandardError,
} from "@jessica-interface/gen-shared";
import * as notion from "../notion";

const CACHE_KEY = "cache:calendar";

function successError(cached: boolean = false, timestamp: string = ""): StandardError {
  return { success: true, errorCode: "", errorMessage: "", cachedData: cached, cacheTimestamp: timestamp };
}

function failError(code: string, message: string, cached: boolean, timestamp: string): StandardError {
  return { success: false, errorCode: code, errorMessage: message, cachedData: cached, cacheTimestamp: timestamp };
}

function toProtoEvent(e: notion.NotionCalendarEvent): CalendarEvent {
  return {
    notionPageId: e.notionPageId,
    title: e.title,
    startDate: e.startDate,
    endDate: e.endDate,
    allDay: e.allDay,
    type: e.type,
    description: e.description,
    location: e.location,
  };
}

export class CalendarService extends CalendarServiceBase {
  async getCalendarEvents(_request: GetCalendarEventsRequest, _client: Client): Promise<CalendarEventsResponse> {
    try {
      const notionEvents = await notion.queryCalendarEvents();
      const events = notionEvents.map(toProtoEvent);
      const timestamp = new Date().toISOString();
      await rootServer.dataStore.appData.set({ key: CACHE_KEY, value: { events, timestamp } });
      return { error: successError(), events };
    } catch (err) {
      const cached = await rootServer.dataStore.appData.get<{ events: CalendarEvent[]; timestamp: string }>(CACHE_KEY);
      const code = err instanceof notion.NotionError ? err.code : "UNKNOWN";
      const message = err instanceof Error ? err.message : "Unknown error";
      if (cached) {
        return {
          error: failError(code, message, true, cached.timestamp),
          events: cached.events,
        };
      }
      return { error: failError(code, message, false, ""), events: [] };
    }
  }
}

export const calendarService = new CalendarService();
