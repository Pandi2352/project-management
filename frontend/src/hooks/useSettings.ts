import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { settingsService } from '../services/settings.service';

export const settingsKeys = {
  all: ['settings'] as const,
  workspace: () => [...settingsKeys.all, 'workspace'] as const,
};

export function useWorkspace() {
  return useQuery({
    queryKey: settingsKeys.workspace(),
    queryFn: () => settingsService.getWorkspace(),
  });
}

export function useUpdateWorkspace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      name?: string;
      logoUrl?: string;
      timezone?: string;
      language?: string;
    }) => settingsService.updateWorkspace(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.workspace() });
    },
  });
}
