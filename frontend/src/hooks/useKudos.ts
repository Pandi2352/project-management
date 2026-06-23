import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { kudosService } from '../services/kudos.service';
import type { CreateKudosPayload } from '../services/kudos.service';

export const kudosKeys = {
  all: ['kudos'] as const,
  list: () => [...kudosKeys.all, 'list'] as const,
  received: () => [...kudosKeys.all, 'received'] as const,
  sent: () => [...kudosKeys.all, 'sent'] as const,
};

export function useKudosList() {
  return useQuery({
    queryKey: kudosKeys.list(),
    queryFn: () => kudosService.getAll(),
  });
}

export function useKudosReceived() {
  return useQuery({
    queryKey: kudosKeys.received(),
    queryFn: () => kudosService.getReceivedByMe(),
  });
}

export function useKudosSent() {
  return useQuery({
    queryKey: kudosKeys.sent(),
    queryFn: () => kudosService.getSentByMe(),
  });
}

export function useCreateKudos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateKudosPayload) => kudosService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kudosKeys.list() });
      queryClient.invalidateQueries({ queryKey: kudosKeys.sent() });
    },
  });
}

export function useDeleteKudos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => kudosService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kudosKeys.all });
    },
  });
}

export function useToggleLikeKudos() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => kudosService.toggleLike(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: kudosKeys.all });
    },
  });
}
