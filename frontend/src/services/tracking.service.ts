import { apiClient } from './apiClient';
import type { Task, TaskPayload, Bug, BugPayload } from '../types/tracking';

export const taskService = {
  list: async (
    projectId: string,
    opts: { storyId?: string; archived?: boolean; sprintId?: string | null } = {},
  ): Promise<Task[]> => {
    const { data } = await apiClient.get<Task[]>('/tasks', {
      params: { projectId, ...opts },
    });
    return data;
  },

  create: async (payload: TaskPayload): Promise<Task> => {
    const { data } = await apiClient.post<Task>('/tasks', payload);
    return data;
  },

  update: async (
    id: string,
    payload: Partial<TaskPayload>,
  ): Promise<Task> => {
    const { data } = await apiClient.patch<Task>(`/tasks/${id}`, payload);
    return data;
  },

  remove: async (id: string): Promise<{ id: string; deleted: true }> => {
    const { data } = await apiClient.delete<{ id: string; deleted: true }>(
      `/tasks/${id}`,
    );
    return data;
  },
};

export const bugService = {
  list: async (projectId: string): Promise<Bug[]> => {
    const { data } = await apiClient.get<Bug[]>('/bugs', {
      params: { projectId },
    });
    return data;
  },

  create: async (payload: BugPayload): Promise<Bug> => {
    const { data } = await apiClient.post<Bug>('/bugs', payload);
    return data;
  },

  update: async (
    id: string,
    payload: Partial<BugPayload>,
  ): Promise<Bug> => {
    const { data } = await apiClient.patch<Bug>(`/bugs/${id}`, payload);
    return data;
  },

  remove: async (id: string): Promise<{ id: string; deleted: true }> => {
    const { data } = await apiClient.delete<{ id: string; deleted: true }>(
      `/bugs/${id}`,
    );
    return data;
  },
};
