import { Client, rootServer } from "@rootsdk/server-app";
import { EmpireStatusServiceBase } from "@jessica-interface/gen-server";
import {
  GetEmpireStatusRequest,
  RefreshEmpireStatusRequest,
  EmpireStatusResponse,
  EmpireLayerStatus,
  StandardError,
} from "@jessica-interface/gen-shared";
import { queryEmpireStatus, NotionError } from "../notion";

const CACHE_KEY = "cache:empire_status";

interface CachedStatus {
  layers: EmpireLayerStatus[];
  timestamp: string;
}

function successError(cached: boolean = false, timestamp: string = ""): StandardError {
  return { success: true, errorCode: "", errorMessage: "", cachedData: cached, cacheTimestamp: timestamp };
}

function failError(code: string, message: string, cached: boolean, timestamp: string): StandardError {
  return { success: false, errorCode: code, errorMessage: message, cachedData: cached, cacheTimestamp: timestamp };
}

export class EmpireStatusService extends EmpireStatusServiceBase {
  async getEmpireStatus(_request: GetEmpireStatusRequest, _client: Client): Promise<EmpireStatusResponse> {
    try {
      const notionLayers = await queryEmpireStatus();
      const layers = notionLayers.map(toProtoLayer);
      const timestamp = new Date().toISOString();
      await rootServer.dataStore.appData.set({ key: CACHE_KEY, value: { layers, timestamp } });
      return { error: successError(), layers };
    } catch (err) {
      return await this.fallbackToCache(err);
    }
  }

  async refreshEmpireStatus(_request: RefreshEmpireStatusRequest, _client: Client): Promise<EmpireStatusResponse> {
    try {
      const notionLayers = await queryEmpireStatus();
      const layers = notionLayers.map(toProtoLayer);
      const timestamp = new Date().toISOString();
      await rootServer.dataStore.appData.set({ key: CACHE_KEY, value: { layers, timestamp } });
      return { error: successError(), layers };
    } catch (err) {
      return await this.fallbackToCache(err);
    }
  }

  private async fallbackToCache(err: unknown): Promise<EmpireStatusResponse> {
    const cached = await rootServer.dataStore.appData.get<CachedStatus>(CACHE_KEY);
    const code = err instanceof NotionError ? err.code : "UNKNOWN";
    const message = err instanceof Error ? err.message : "Unknown error";
    if (cached) {
      return {
        error: failError(code, message, true, cached.timestamp),
        layers: cached.layers,
      };
    }
    console.warn("[EmpireStatus] Notion error, no cache: returning empty layers.", { code, message });
    return { error: failError(code, message, false, ""), layers: [] };
  }
}

function toProtoLayer(n: { layer: string; status: string; blockers: string[]; nextAction: string; lastUpdated: string; owner: string }): EmpireLayerStatus {
  return {
    layer: n.layer,
    status: n.status,
    blockers: n.blockers.slice(0, 3),
    nextAction: n.nextAction,
    lastUpdated: n.lastUpdated,
    owner: n.owner,
  };
}

export const empireStatusService = new EmpireStatusService();
