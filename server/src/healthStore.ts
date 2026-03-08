import { rootServer, KeyValueStore } from "@rootsdk/server-app";
import { randomUUID } from "crypto";

export interface StoredHealthEntry {
  id: string;
  notionPageId: string;
  mood: number;
  energy: number;
  sleepHours: number;
  sleepQuality: number;
  notes: string;
  loggedAt: string;
  syncStatus: "synced" | "pending" | "failed";
}

const KEY_PREFIX = "health:entry:";

function store(): KeyValueStore {
  return rootServer.dataStore.appData;
}

export async function saveEntry(entry: Omit<StoredHealthEntry, "id">): Promise<StoredHealthEntry> {
  const id = randomUUID();
  const record: StoredHealthEntry = { id, ...entry };
  await store().set({ key: `${KEY_PREFIX}${id}`, value: record });
  return record;
}

export async function getHistory(days: number = 7): Promise<StoredHealthEntry[]> {
  const entries = await store().selectValue<StoredHealthEntry>(`${KEY_PREFIX}%`);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  cutoff.setHours(0, 0, 0, 0);
  const cutoffIso = cutoff.toISOString();

  return entries
    .filter((e) => e.loggedAt >= cutoffIso)
    .sort((a, b) => (b.loggedAt > a.loggedAt ? 1 : -1));
}

export async function getPendingEntries(): Promise<StoredHealthEntry[]> {
  const entries = await store().selectValue<StoredHealthEntry>(`${KEY_PREFIX}%`);
  return entries.filter((e) => e.syncStatus === "pending");
}

export async function updateSyncStatus(
  id: string,
  syncStatus: "synced" | "pending" | "failed",
  notionPageId?: string
): Promise<void> {
  const key = `${KEY_PREFIX}${id}`;
  const existing = await store().get<StoredHealthEntry>(key);
  if (!existing) return;
  existing.syncStatus = syncStatus;
  if (notionPageId) existing.notionPageId = notionPageId;
  await store().set({ key, value: existing });
}
