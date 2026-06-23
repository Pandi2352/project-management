import { apiClient } from './apiClient';

export interface Release {
  id: string;
  name: string;
  description: string;
  status: 'UNRELEASED' | 'RELEASED' | 'ARCHIVED';
  projectId: string;
  startDate?: string | null;
  releaseDate?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ReleasePayload {
  name: string;
  description?: string;
  status?: 'UNRELEASED' | 'RELEASED' | 'ARCHIVED';
  projectId: string;
  startDate?: string | null;
  releaseDate?: string | null;
}

export const releaseService = {
  list: async (projectId: string): Promise<Release[]> => {
    const { data } = await apiClient.get<Release[]>('/releases', {
      params: { projectId },
    });
    return data;
  },

  create: async (payload: ReleasePayload): Promise<Release> => {
    const { data } = await apiClient.post<Release>('/releases', payload);
    return data;
  },

  update: async (id: string, payload: Partial<ReleasePayload>): Promise<Release> => {
    const { data } = await apiClient.patch<Release>(`/releases/${id}`, payload);
    return data;
  },

  remove: async (id: string): Promise<{ id: string; deleted: true }> => {
    const { data } = await apiClient.delete<{ id: string; deleted: true }>(`/releases/${id}`);
    return data;
  },
};
