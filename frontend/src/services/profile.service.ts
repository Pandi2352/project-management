import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { AppUser, UserPreferences, NotificationPreferences } from '../types/users';

export const profileService = {
  get: async (): Promise<AppUser> => {
    const { data } = await apiClient.get<AppUser>(API_ENDPOINTS.profile.base);
    return data;
  },

  update: async (payload: {
    name?: string;
    avatarUrl?: string;
    preferences?: UserPreferences;
    notificationPreferences?: NotificationPreferences;
  }): Promise<AppUser> => {
    const { data } = await apiClient.patch<AppUser>(
      API_ENDPOINTS.profile.base,
      payload,
    );
    return data;
  },

  changePassword: async (
    currentPassword: string,
    newPassword: string,
  ): Promise<{ success: true }> => {
    const { data } = await apiClient.post<{ success: true }>(
      API_ENDPOINTS.profile.changePassword,
      { currentPassword, newPassword },
    );
    return data;
  },
};
