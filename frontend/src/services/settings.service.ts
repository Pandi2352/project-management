import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { Workspace } from '../types/users';

export const settingsService = {
  getWorkspace: async (): Promise<Workspace> => {
    const { data } = await apiClient.get<Workspace>(API_ENDPOINTS.settings.base);
    return data;
  },

  updateWorkspace: async (payload: {
    name?: string;
    logoUrl?: string;
    timezone?: string;
    language?: string;
  }): Promise<Workspace> => {
    const { data } = await apiClient.patch<Workspace>(
      API_ENDPOINTS.settings.base,
      payload,
    );
    return data;
  },
};
