import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type {
  Project,
  ProjectStatus,
  User,
  ProjectLabel,
  CustomFieldDef,
} from '../types/projects';

/** Payload sent to the API when creating a project. */
export interface ProjectPayload {
  name: string;
  client: string;
  email: string;
  phone?: string;
  status: ProjectStatus;
  assignee: User | null;
  teamLead?: User | null;
  developers?: User[];
  wallpaper?: string;
  budget: number;
  notes?: string;
  labels?: ProjectLabel[];
  customFields?: CustomFieldDef[];
}

/** Query params accepted by the list endpoint. */
export interface ProjectQuery {
  search?: string;
  status?: ProjectStatus;
  assigneeId?: string;
  unassigned?: boolean;
  page?: number;
  limit?: number;
}

/** Paginated list response shape returned by GET /projects. */
export interface PaginatedProjects {
  items: Project[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/** Global counts powering the dashboard cards. */
export interface ProjectStats {
  total: number;
  myProjects: number;
  unassigned: number;
  inProgress: number;
  inReview: number;
  done: number;
  totalBudget: number;
}

const { projects } = API_ENDPOINTS;

/**
 * Project module API connectivity. Every call to the backend `/projects`
 * resource goes through here using the shared apiClient instance.
 */
export const projectService = {
  list: async (query: ProjectQuery = {}): Promise<PaginatedProjects> => {
    const { data } = await apiClient.get<PaginatedProjects>(projects.base, {
      params: query,
    });
    return data;
  },

  stats: async (assigneeId?: string): Promise<ProjectStats> => {
    const { data } = await apiClient.get<ProjectStats>(projects.stats, {
      params: assigneeId ? { assigneeId } : undefined,
    });
    return data;
  },

  getOne: async (id: string): Promise<Project> => {
    const { data } = await apiClient.get<Project>(projects.byId(id));
    return data;
  },

  create: async (payload: ProjectPayload): Promise<Project> => {
    const { data } = await apiClient.post<Project>(projects.base, payload);
    return data;
  },

  update: async (
    id: string,
    payload: Partial<ProjectPayload>,
  ): Promise<Project> => {
    const { data } = await apiClient.patch<Project>(
      projects.byId(id),
      payload,
    );
    return data;
  },

  remove: async (id: string): Promise<{ id: string; deleted: true }> => {
    const { data } = await apiClient.delete<{ id: string; deleted: true }>(
      projects.byId(id),
    );
    return data;
  },
};
