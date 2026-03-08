import { useState, useEffect, useCallback } from "react";
import { taskServiceClient } from "@jessica-interface/gen-client";
import { Task, StandardError } from "@jessica-interface/gen-shared";

interface TaskState {
  tasks: Task[];
  loading: boolean;
  error: StandardError | null;
}

export function useTasks() {
  const [state, setState] = useState<TaskState>({
    tasks: [],
    loading: true,
    error: null,
  });
  const [layerFilter, setLayerFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const fetchTasks = useCallback(async (layer?: string, status?: string) => {
    setState((prev) => ({ ...prev, loading: true }));
    try {
      const res = await taskServiceClient.getTasks({
        layerFilter: layer || "",
        statusFilter: status || "",
      });
      setState({
        tasks: res.tasks,
        loading: false,
        error: res.error?.success === false ? res.error : null,
      });
    } catch {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: { success: false, errorCode: "UNKNOWN", errorMessage: "Failed to load tasks.", cachedData: false, cacheTimestamp: "" },
      }));
    }
  }, []);

  useEffect(() => {
    fetchTasks(layerFilter, statusFilter);
  }, [fetchTasks, layerFilter, statusFilter]);

  const completeTask = useCallback(async (notionPageId: string): Promise<StandardError | null> => {
    try {
      const res = await taskServiceClient.completeTask({ notionPageId });
      if (res.error?.success === false) return res.error;
      await fetchTasks(layerFilter, statusFilter);
      return null;
    } catch {
      return { success: false, errorCode: "UNKNOWN", errorMessage: "Could not complete task. Try again.", cachedData: false, cacheTimestamp: "" };
    }
  }, [fetchTasks, layerFilter, statusFilter]);

  const createTask = useCallback(async (title: string, layer: string, priority: string, notes: string): Promise<StandardError | null> => {
    try {
      const res = await taskServiceClient.createTask({ title, layer, priority, notes });
      if (res.error?.success === false) return res.error;
      await fetchTasks(layerFilter, statusFilter);
      return null;
    } catch {
      return { success: false, errorCode: "UNKNOWN", errorMessage: "Could not create task. Try again.", cachedData: false, cacheTimestamp: "" };
    }
  }, [fetchTasks, layerFilter, statusFilter]);

  return {
    ...state,
    layerFilter,
    statusFilter,
    setLayerFilter,
    setStatusFilter,
    completeTask,
    createTask,
    refetch: () => fetchTasks(layerFilter, statusFilter),
  };
}
