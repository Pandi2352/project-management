import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { Contact, ContactPayload } from '../types/contacts';

export interface ContactQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export interface PaginatedContacts {
  items: Contact[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const contactService = {
  list: async (query: ContactQuery = {}): Promise<PaginatedContacts> => {
    const { data } = await apiClient.get<PaginatedContacts>(
      API_ENDPOINTS.contacts.base,
      { params: query },
    );
    return data;
  },

  get: async (id: string): Promise<Contact> => {
    const { data } = await apiClient.get<Contact>(
      API_ENDPOINTS.contacts.byId(id),
    );
    return data;
  },

  create: async (payload: ContactPayload): Promise<Contact> => {
    const { data } = await apiClient.post<Contact>(
      API_ENDPOINTS.contacts.base,
      payload,
    );
    return data;
  },

  update: async (id: string, payload: Partial<ContactPayload>): Promise<Contact> => {
    const { data } = await apiClient.patch<Contact>(
      API_ENDPOINTS.contacts.byId(id),
      payload,
    );
    return data;
  },

  delete: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.contacts.byId(id));
  },
};
