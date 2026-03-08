import { Client, rootServer } from "@rootsdk/server-app";
import { HealthServiceBase } from "@jessica-interface/gen-server";
import {
  LogHealthEntryRequest,
  HealthLogResponse,
  GetHealthHistoryRequest,
  HealthHistoryResponse,
  SyncPendingHealthRequest,
  SyncPendingHealthResponse,
  HealthEntry,
  StandardError,
} from "@jessica-interface/gen-shared";
import { getConfig } from "../config";
import { createHealthEntry, NotionError } from "../notion";
import * as healthStore from "../healthStore";
import { StoredHealthEntry } from "../healthStore";

function successError(): StandardError {
  return { success: true, errorCode: "", errorMessage: "", cachedData: false, cacheTimestamp: "" };
}

function failError(code: string, message: string): StandardError {
  return { success: false, errorCode: code, errorMessage: message, cachedData: false, cacheTimestamp: "" };
}

async function checkHealthAccess(client: Client): Promise<boolean> {
  const config = getConfig();
  const roleName = config.healthAccessRole;
  try {
    const roles = await rootServer.community.communityRoles.list();
    const healthRole = roles.find((r) => r.name === roleName);
    if (!healthRole) return false;
    const memberRoles = await rootServer.community.communityMemberRoles.list({ userId: client.userId });
    return (memberRoles.communityRoleIds || []).some((id) => id === healthRole.id);
  } catch {
    return false;
  }
}

function toProtoEntry(e: StoredHealthEntry): HealthEntry {
  return {
    id: e.id,
    notionPageId: e.notionPageId || "",
    mood: e.mood,
    energy: e.energy,
    sleepHours: e.sleepHours,
    sleepQuality: e.sleepQuality,
    notes: e.notes || "",
    loggedAt: e.loggedAt,
    syncStatus: e.syncStatus,
  };
}

export class HealthService extends HealthServiceBase {
  async logHealthEntry(request: LogHealthEntryRequest, client: Client): Promise<HealthLogResponse> {
    const hasAccess = await checkHealthAccess(client);
    if (!hasAccess) {
      return { error: failError("AUTH_FAILED", "You don't have access to the Health Tracker."), entry: undefined };
    }

    const loggedAt = new Date().toISOString();
    const stored = await healthStore.saveEntry({
      notionPageId: "",
      mood: request.mood,
      energy: request.energy,
      sleepHours: request.sleepHours,
      sleepQuality: request.sleepQuality,
      notes: request.notes || "",
      loggedAt,
      syncStatus: "pending",
    });

    try {
      const notionId = await createHealthEntry({
        mood: request.mood,
        energy: request.energy,
        sleepHours: request.sleepHours,
        sleepQuality: request.sleepQuality,
        notes: request.notes || "",
        loggedAt,
      });
      await healthStore.updateSyncStatus(stored.id, "synced", notionId);
      stored.syncStatus = "synced";
      stored.notionPageId = notionId;
    } catch {
      // Saved locally, Notion sync pending
    }

    return { error: successError(), entry: toProtoEntry(stored) };
  }

  async getHealthHistory(request: GetHealthHistoryRequest, client: Client): Promise<HealthHistoryResponse> {
    const hasAccess = await checkHealthAccess(client);
    if (!hasAccess) {
      return { error: failError("AUTH_FAILED", "You don't have access to the Health Tracker."), entries: [] };
    }

    const days = request.days > 0 ? request.days : 7;
    const entries = await healthStore.getHistory(days);
    return { error: successError(), entries: entries.map(toProtoEntry) };
  }

  async syncPendingHealth(_request: SyncPendingHealthRequest, client: Client): Promise<SyncPendingHealthResponse> {
    const hasAccess = await checkHealthAccess(client);
    if (!hasAccess) {
      return { error: failError("AUTH_FAILED", "You don't have access to the Health Tracker."), syncedCount: 0, failedCount: 0 };
    }

    const pending = await healthStore.getPendingEntries();
    let synced = 0;
    let failed = 0;

    for (const entry of pending) {
      try {
        const notionId = await createHealthEntry({
          mood: entry.mood,
          energy: entry.energy,
          sleepHours: entry.sleepHours,
          sleepQuality: entry.sleepQuality,
          notes: entry.notes,
          loggedAt: entry.loggedAt,
        });
        await healthStore.updateSyncStatus(entry.id, "synced", notionId);
        synced++;
      } catch {
        await healthStore.updateSyncStatus(entry.id, "failed");
        failed++;
      }
    }

    return { error: successError(), syncedCount: synced, failedCount: failed };
  }
}

export const healthService = new HealthService();
