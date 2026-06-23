import { apiClient } from './apiClient';
import { API_ENDPOINTS } from './endpoints';
import type { TechTalkPost } from '../types/users';

interface CreateTechTalkPayload {
  title: string;
  content: string;
  tags?: string[];
  status?: 'draft' | 'published';
}

interface UpdateTechTalkPayload {
  title?: string;
  content?: string;
  tags?: string[];
  status?: 'draft' | 'published';
}

interface GenerateParams {
  prompt: string;
  size?: 'short' | 'medium' | 'long';
  tone?: 'professional' | 'casual' | 'technical';
  instructions?: string;
}

export interface GenerateResponse {
  title: string;
  content: string;
  tags: string[];
}

export interface TrendingTopic {
  title: string;
  description: string;
}

export interface TrendingResponse {
  topics: TrendingTopic[];
}

export const techTalkService = {
  getAll: async (): Promise<TechTalkPost[]> => {
    const { data } = await apiClient.get<TechTalkPost[]>(API_ENDPOINTS.techTalk.base);
    return data;
  },

  getById: async (id: string): Promise<TechTalkPost> => {
    const { data } = await apiClient.get<TechTalkPost>(API_ENDPOINTS.techTalk.byId(id));
    return data;
  },

  create: async (payload: CreateTechTalkPayload): Promise<TechTalkPost> => {
    const { data } = await apiClient.post<TechTalkPost>(API_ENDPOINTS.techTalk.base, payload);
    return data;
  },

  update: async (id: string, payload: UpdateTechTalkPayload): Promise<TechTalkPost> => {
    const { data } = await apiClient.patch<TechTalkPost>(API_ENDPOINTS.techTalk.byId(id), payload);
    return data;
  },

  publish: async (id: string): Promise<TechTalkPost> => {
    const { data } = await apiClient.post<TechTalkPost>(API_ENDPOINTS.techTalk.publish(id));
    return data;
  },

  like: async (id: string): Promise<TechTalkPost> => {
    const { data } = await apiClient.post<TechTalkPost>(API_ENDPOINTS.techTalk.like(id));
    return data;
  },

  unlike: async (id: string): Promise<TechTalkPost> => {
    const { data } = await apiClient.post<TechTalkPost>(API_ENDPOINTS.techTalk.unlike(id));
    return data;
  },

  remove: async (id: string): Promise<void> => {
    await apiClient.delete(API_ENDPOINTS.techTalk.byId(id));
  },

  generate: async (params: GenerateParams): Promise<GenerateResponse> => {
    const { data } = await apiClient.post<GenerateResponse>(API_ENDPOINTS.techTalk.generate, params);
    return data;
  },

  getTrendingTopics: async (page: number = 1): Promise<TrendingTopic[]> => {
    const { data } = await apiClient.get<TrendingResponse>(API_ENDPOINTS.techTalk.trending, { params: { page } });
    return data.topics;
  },

  askAi: async (id: string, question: string): Promise<string> => {
    const { data } = await apiClient.post<{ answer: string }>(API_ENDPOINTS.techTalk.askAi(id), { question });
    return data.answer;
  },

  getSuggestedQuestions: async (id: string): Promise<string[]> => {
    const { data } = await apiClient.get<{ questions: string[] }>(API_ENDPOINTS.techTalk.suggestedQuestions(id));
    return data.questions;
  },
};
