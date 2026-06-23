import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { AuthUser } from '../types/users';

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface VerifyInviteResponse {
  email: string;
  name?: string;
  role: string;
  expiresAt: string;
}

export const authService = {
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const { data } = await apiClient.post<LoginResponse>(
      API_ENDPOINTS.auth.login,
      { email, password },
    );
    return data;
  },

  me: async (): Promise<AuthUser> => {
    const { data } = await apiClient.get<AuthUser>(API_ENDPOINTS.auth.me);
    return data;
  },

  logout: async (): Promise<void> => {
    await apiClient.post(API_ENDPOINTS.auth.logout);
  },

  verifyInvite: async (token: string): Promise<VerifyInviteResponse> => {
    const { data } = await apiClient.get<VerifyInviteResponse>(
      API_ENDPOINTS.invitations.verify,
      { params: { token } },
    );
    return data;
  },

  acceptInvite: async (payload: {
    token: string;
    name: string;
    password: string;
  }): Promise<{ email: string }> => {
    const { data } = await apiClient.post<{ email: string }>(
      API_ENDPOINTS.invitations.accept,
      payload,
    );
    return data;
  },

  forgotPassword: async (email: string): Promise<{ success: true }> => {
    const { data } = await apiClient.post<{ success: true }>(
      API_ENDPOINTS.auth.forgotPassword,
      { email },
    );
    return data;
  },

  resetPassword: async (
    token: string,
    password: string,
  ): Promise<{ success: true }> => {
    const { data } = await apiClient.post<{ success: true }>(
      API_ENDPOINTS.auth.resetPassword,
      { token, password },
    );
    return data;
  },
};
