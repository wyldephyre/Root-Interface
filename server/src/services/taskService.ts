import { Client, rootServer } from "@rootsdk/server-app";
import { TaskServiceBase } from "@jessica-interface/gen-server";
import {
  GetTasksRequest,
  TasksResponse,
  CompleteTaskRequest,
  CompleteTaskResponse,
  CreateTaskRequest,
  CreateTaskResponse,
  Task,
  StandardError,
} from "@jessica-interface/gen-shared";
import * as notion from "../notion";

const CACHE_KEY = "cache:tasks";

function successError(cached: boolean = false, timestamp: string = ""): StandardError {
  return { success: true, errorCode: "", errorMessage: "", cachedData: cached, cacheTimestamp: timestamp };
}

function failError(code: string, message: string): StandardError {
  return { success: false, errorCode: code, errorMessage: message, cachedData: false, cacheTimestamp: "" };
}

function toProtoTask(t: notion.NotionTask): Task {
  return {
    notionPageId: t.notionPageId,
    title: t.title,
    status: t.status,
    priority: t.priority,
    layer: t.layer,
    dueDate: t.dueDate,
    notes: t.notes,
  };
}

export class TaskService extends TaskServiceBase {
  async getTasks(request: GetTasksRequest, _client: Client): Promise<TasksResponse> {
    const layerFilter = request.layerFilter || undefined;
    const statusFilter = request.statusFilter || undefined;

    try {
      const notionTasks = await notion.queryTasks(layerFilter, statusFilter);
      const tasks = notionTasks.map(toProtoTask);
      const timestamp = new Date().toISOString();
      await rootServer.dataStore.appData.set({ key: CACHE_KEY, value: { tasks, timestamp } });
      return { error: successError(), tasks };
    } catch (err) {
      const cached = await rootServer.dataStore.appData.get<{ tasks: Task[]; timestamp: string }>(CACHE_KEY);
      const code = err instanceof notion.NotionError ? err.code : "UNKNOWN";
      const message = err instanceof Error ? err.message : "Unknown error";
      if (cached) {
        return { error: failError(code, message), tasks: cached.tasks };
      }
      return { error: failError(code, message), tasks: [] };
    }
  }

  async completeTask(request: CompleteTaskRequest, _client: Client): Promise<CompleteTaskResponse> {
    try {
      const updated = await notion.patchTaskComplete(request.notionPageId);
      return { error: successError(), task: toProtoTask(updated) };
    } catch (err) {
      const code = err instanceof notion.NotionError ? err.code : "UNKNOWN";
      const message = err instanceof Error ? err.message : "Could not complete task. Try again.";
      return { error: failError(code, message), task: undefined };
    }
  }

  async createTask(request: CreateTaskRequest, _client: Client): Promise<CreateTaskResponse> {
    try {
      const created = await notion.createTask(
        request.title,
        request.layer,
        request.priority || "P3 Normal",
        request.notes || undefined
      );
      return { error: successError(), task: toProtoTask(created) };
    } catch (err) {
      const code = err instanceof notion.NotionError ? err.code : "UNKNOWN";
      const message = err instanceof Error ? err.message : "Could not create task. Try again.";
      return { error: failError(code, message), task: undefined };
    }
  }
}

export const taskService = new TaskService();
