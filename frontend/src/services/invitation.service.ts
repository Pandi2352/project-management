import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { Invitation, InvitationStatus } from '../types/users';

export interface InvitationQuery {
  status?: InvitationStatus;
  page?: number;
  limit?: number;
}

export interface PaginatedInvitations {
  items: Invitation[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateInvitationResponse {
  invitation: Invitation;
  inviteUrl: string; // dev convenience (link is also logged server-side)
}

const { invitations } = API_ENDPOINTS;

export const invitationService = {
  create: async (
    email: string,
    role: string,
    name?: string,
  ): Promise<CreateInvitationResponse> => {
    const { data } = await apiClient.post<CreateInvitationResponse>(
      invitations.base,
      { email, role, name },
    );
    return data;
  },

  list: async (query: InvitationQuery = {}): Promise<PaginatedInvitations> => {
    const { data } = await apiClient.get<PaginatedInvitations>(
      invitations.base,
      { params: query },
    );
    return data;
  },

  resend: async (id: string): Promise<CreateInvitationResponse> => {
    const { data } = await apiClient.post<CreateInvitationResponse>(
      invitations.resend(id),
    );
    return data;
  },

  revoke: async (id: string): Promise<Invitation> => {
    const { data } = await apiClient.delete<Invitation>(invitations.byId(id));
    return data;
  },
};
