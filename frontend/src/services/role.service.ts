import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { PermissionGroup, Role } from '../types/users';

export const roleService = {
  list: async (): Promise<Role[]> => {
    const { data } = await apiClient.get<Role[]>(API_ENDPOINTS.roles.base);
    return data;
  },

  permissions: async (): Promise<{ groups: PermissionGroup[] }> => {
    const { data } = await apiClient.get<{ groups: PermissionGroup[] }>(
      API_ENDPOINTS.permissions,
    );
    return data;
  },
};
