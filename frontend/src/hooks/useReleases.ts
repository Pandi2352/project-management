import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { releaseService } from '../services/release.service';
import type { ReleasePayload } from '../services/release.service';

export function useReleases(projectId: string | null) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['releases', projectId],
    queryFn: () => releaseService.list(projectId!),
    enabled: !!projectId,
  });

  const createMutation = useMutation({
    mutationFn: (payload: ReleasePayload) => releaseService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['releases', projectId] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<ReleasePayload> }) =>
      releaseService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['releases', projectId] });
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => releaseService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['releases', projectId] });
      queryClient.invalidateQueries({ queryKey: ['tasks', projectId] });
    },
  });

  return {
    ...query,
    createRelease: createMutation,
    updateRelease: updateMutation,
    deleteRelease: deleteMutation,
  };
}
