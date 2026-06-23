import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { Kudos } from '../types/kudos';

export interface CreateKudosPayload {
  recipientId: string;
  recipientName: string;
  recipientEmail: string;
  message: string;
  gif?: { url: string; previewUrl: string; width: number; height: number };
  emoji?: string;
  tags?: string[];
}

export const kudosService = {
  getAll: async (): Promise<Kudos[]> => {
    const { data } = await apiClient.get<Kudos[]>(API_ENDPOINTS.kudos.base);
    return data;
  },

  getById: async (id: string): Promise<Kudos> => {
    const { data } = await apiClient.get<Kudos>(API_ENDPOINTS.kudos.byId(id));
    return data;
  },

  create: async (payload: CreateKudosPayload): Promise<Kudos> => {
    const { data } = await apiClient.post<Kudos>(API_ENDPOINTS.kudos.base, payload);
    return data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.kudos.byId(id));
  },

  getReceivedByMe: async (): Promise<Kudos[]> => {
    const { data } = await apiClient.get<Kudos[]>(API_ENDPOINTS.kudos.receivedMe);
    return data;
  },

  getSentByMe: async (): Promise<Kudos[]> => {
    const { data } = await apiClient.get<Kudos[]>(API_ENDPOINTS.kudos.sentMe);
    return data;
  },

  toggleLike: async (id: string): Promise<Kudos> => {
    const { data } = await apiClient.patch<Kudos>(`${API_ENDPOINTS.kudos.base}/${id}/toggle-like`);
    return data;
  },
};
