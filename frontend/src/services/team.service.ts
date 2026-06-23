import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { Team } from '../types/users';

export interface TeamMemberPayload {
  userId: string;
  name: string;
  email: string;
}

interface CreateTeamPayload {
  name: string;
  description?: string;
  members?: TeamMemberPayload[];
  leadUserId?: string | null;
  notes?: string;
  notesColor?: string;
}

interface UpdateTeamPayload {
  name?: string;
  description?: string;
  members?: TeamMemberPayload[];
  leadUserId?: string | null;
  notes?: string;
  notesColor?: string;
}

export const teamService = {
  getAll: async (): Promise<Team[]> => {
    const { data } = await apiClient.get<Team[]>(API_ENDPOINTS.teams.base);
    return data;
  },

  getById: async (id: string): Promise<Team> => {
    const { data } = await apiClient.get<Team>(API_ENDPOINTS.teams.byId(id));
    return data;
  },

  create: async (payload: CreateTeamPayload): Promise<Team> => {
    const { data } = await apiClient.post<Team>(API_ENDPOINTS.teams.base, payload);
    return data;
  },

  update: async (id: string, payload: UpdateTeamPayload): Promise<Team> => {
    const { data } = await apiClient.patch<Team>(API_ENDPOINTS.teams.byId(id), payload);
    return data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.teams.byId(id));
  },
};
