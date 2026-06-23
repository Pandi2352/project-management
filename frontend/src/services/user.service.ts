import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { AppUser, UserStatus } from '../types/users';

export interface UserQuery {
  search?: string;
  role?: string;
  status?: UserStatus;
  page?: number;
  limit?: number;
}

export interface PaginatedUsers {
  items: AppUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface UserStats {
  total: number;
  active: number;
  invited: number;
  disabled: number;
  byRole: { role: string; count: number }[];
}

const { users } = API_ENDPOINTS;

export const userService = {
  list: async (query: UserQuery = {}): Promise<PaginatedUsers> => {
    const { data } = await apiClient.get<PaginatedUsers>(users.base, {
      params: query,
    });
    return data;
  },

  stats: async (): Promise<UserStats> => {
    const { data } = await apiClient.get<UserStats>(users.stats);
    return data;
  },

  update: async (
    id: string,
    payload: { name?: string; role?: string; avatarUrl?: string },
  ): Promise<AppUser> => {
    const { data } = await apiClient.patch<AppUser>(users.byId(id), payload);
    return data;
  },

  setStatus: async (
    id: string,
    status: 'ACTIVE' | 'DISABLED',
  ): Promise<AppUser> => {
    const { data } = await apiClient.patch<AppUser>(users.status(id), {
      status,
    });
    return data;
  },

  remove: async (id: string): Promise<{ id: string; deleted: true }> => {
    const { data } = await apiClient.delete<{ id: string; deleted: true }>(
      users.byId(id),
    );
    return data;
  },
};
