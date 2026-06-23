import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { SearchCriteria } from './search.service';

export type SavedFilterType = 'tasks' | 'bugs';

export interface SavedFilter {
  id: string;
  name: string;
  type: SavedFilterType;
  criteria: SearchCriteria;
  createdAt: string;
}

export interface CreateSavedFilterPayload {
  name: string;
  type: SavedFilterType;
  criteria: SearchCriteria;
}

export const savedFiltersService = {
  list: async (): Promise<SavedFilter[]> => {
    const { data } = await apiClient.get<SavedFilter[]>(API_ENDPOINTS.savedFilters.base);
    return data;
  },
  create: async (payload: CreateSavedFilterPayload): Promise<SavedFilter> => {
    const { data } = await apiClient.post<SavedFilter>(API_ENDPOINTS.savedFilters.base, payload);
    return data;
  },
  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.savedFilters.byId(id));
  },
};
