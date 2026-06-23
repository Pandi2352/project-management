import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { techTalkService } from '../services/techTalk.service';

export const techTalkKeys = {
  all: ['techTalk'] as const,
  list: () => [...techTalkKeys.all, 'list'] as const,
  detail: (id: string) => [...techTalkKeys.all, 'detail', id] as const,
};

export function useTechTalkPosts() {
  return useQuery({
    queryKey: techTalkKeys.list(),
    queryFn: () => techTalkService.getAll(),
  });
}

export function useTechTalkPost(id: string) {
  return useQuery({
    queryKey: techTalkKeys.detail(id),
    queryFn: () => techTalkService.getById(id),
    enabled: !!id,
  });
}

export function useCreateTechTalkPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { title: string; content: string; tags?: string[]; status?: 'draft' | 'published' }) =>
      techTalkService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: techTalkKeys.list() });
    },
  });
}

export function useUpdateTechTalkPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { title?: string; content?: string; tags?: string[] } }) =>
      techTalkService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: techTalkKeys.list() });
    },
  });
}

export function usePublishTechTalkPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => techTalkService.publish(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: techTalkKeys.list() });
    },
  });
}

export function useLikeTechTalkPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, liked }: { id: string; liked: boolean }) =>
      liked ? techTalkService.unlike(id) : techTalkService.like(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: techTalkKeys.list() });
    },
  });
}

export function useDeleteTechTalkPost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => techTalkService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: techTalkKeys.list() });
    },
  });
}
