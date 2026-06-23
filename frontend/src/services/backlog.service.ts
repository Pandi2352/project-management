import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { Epic, Sprint, Story } from '../types/backlog';

export const sprintService = {
  list: async (projectId: string): Promise<Sprint[]> => {
    const { data } = await apiClient.get<Sprint[]>(API_ENDPOINTS.sprints.base, {
      params: { projectId },
    });
    return data;
  },
  create: async (payload: { name: string; goal?: string; projectId: string }): Promise<Sprint> => {
    const { data } = await apiClient.post<Sprint>(API_ENDPOINTS.sprints.base, payload);
    return data;
  },
  start: async (id: string): Promise<Sprint> => {
    const { data } = await apiClient.patch<Sprint>(API_ENDPOINTS.sprints.start(id));
    return data;
  },
  complete: async (id: string): Promise<Sprint> => {
    const { data } = await apiClient.patch<Sprint>(API_ENDPOINTS.sprints.complete(id));
    return data;
  },
  remove: async (id: string): Promise<{ id: string }> => {
    const { data } = await apiClient.delete<{ id: string }>(API_ENDPOINTS.sprints.byId(id));
    return data;
  },
};

export const epicService = {
  list: async (projectId: string): Promise<Epic[]> => {
    const { data } = await apiClient.get<Epic[]>(API_ENDPOINTS.epics.base, {
      params: { projectId },
    });
    return data;
  },
  create: async (payload: { title: string; projectId: string; color?: string }): Promise<Epic> => {
    const { data } = await apiClient.post<Epic>(API_ENDPOINTS.epics.base, payload);
    return data;
  },
  remove: async (id: string): Promise<{ id: string }> => {
    const { data } = await apiClient.delete<{ id: string }>(API_ENDPOINTS.epics.byId(id));
    return data;
  },
};

export interface StoryPayload {
  title: string;
  description?: string;
  projectId: string;
  status?: Story['status'];
  priority?: Story['priority'];
  storyPoints?: number;
  epicId?: string | null;
  sprintId?: string | null;
  assigneeId?: string | null;
}

export const storyService = {
  list: async (projectId: string): Promise<Story[]> => {
    const { data } = await apiClient.get<Story[]>(API_ENDPOINTS.stories.base, {
      params: { projectId },
    });
    return data;
  },
  create: async (payload: StoryPayload): Promise<Story> => {
    const { data } = await apiClient.post<Story>(API_ENDPOINTS.stories.base, payload);
    return data;
  },
  update: async (id: string, payload: Partial<StoryPayload>): Promise<Story> => {
    const { data } = await apiClient.patch<Story>(API_ENDPOINTS.stories.byId(id), payload);
    return data;
  },
  remove: async (id: string): Promise<{ id: string }> => {
    const { data } = await apiClient.delete<{ id: string }>(API_ENDPOINTS.stories.byId(id));
    return data;
  },
};
