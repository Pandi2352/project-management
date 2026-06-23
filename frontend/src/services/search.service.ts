import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';

export interface TaskSearchResult {
  id: string;
  key?: string;
  title: string;
  status: string;
  priority: string;
  dueDate: string | null;
  labels: string[];
  projectId: string;
  projectKey: string;
  projectName: string;
  assigneeName: string | null;
  updatedAt: string | null;
}

export interface BugSearchResult {
  id: string;
  title: string;
  status: string;
  severity: string;
  projectId: string;
  projectKey: string;
  projectName: string;
  assigneeName: string | null;
  updatedAt: string | null;
}

export interface SearchCriteria {
  q?: string;
  status?: string;
  priority?: string; // tasks
  severity?: string; // bugs
  assigneeId?: string;
  projectId?: string;
  label?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedSearch<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Strip empty values so the URL stays clean.
function clean(params: SearchCriteria): Record<string, string> {
  const out: Record<string, string> = {};
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') out[k] = String(v);
  });
  return out;
}

export const searchService = {
  tasks: async (criteria: SearchCriteria): Promise<PaginatedSearch<TaskSearchResult>> => {
    const { data } = await apiClient.get<PaginatedSearch<TaskSearchResult>>(API_ENDPOINTS.search.tasks, {
      params: clean(criteria),
    });
    return data;
  },
  bugs: async (criteria: SearchCriteria): Promise<PaginatedSearch<BugSearchResult>> => {
    const { data } = await apiClient.get<PaginatedSearch<BugSearchResult>>(API_ENDPOINTS.search.bugs, {
      params: clean(criteria),
    });
    return data;
  },
};
