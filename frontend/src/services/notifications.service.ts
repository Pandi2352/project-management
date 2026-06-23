import { apiClient } from './apiClient';
import type { Notification } from '../types/notifications';

export const notificationsService = {
  getAll: async (): Promise<Notification[]> => {
    const { data } = await apiClient.get<Notification[]>('/notifications');
    return data;
  },

  markAsRead: async (id: string): Promise<Notification> => {
    const { data } = await apiClient.patch<Notification>(`/notifications/${id}/read`);
    return data;
  },

  markAllAsRead: async (): Promise<{ success: boolean }> => {
    const { data } = await apiClient.patch<{ success: boolean }>('/notifications/read-all');
    return data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(`/notifications/${id}`);
  },
};
