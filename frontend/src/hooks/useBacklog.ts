import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  epicService,
  sprintService,
  storyService,
  type StoryPayload,
} from '../services/backlog.service';

const keys = {
  sprints: (projectId: string) => ['sprints', projectId] as const,
  epics: (projectId: string) => ['epics', projectId] as const,
  stories: (projectId: string) => ['stories', projectId] as const,
};

// --- Sprints ---
export function useSprints(projectId: string) {
  return useQuery({
    queryKey: keys.sprints(projectId),
    queryFn: () => sprintService.list(projectId),
    enabled: !!projectId,
  });
}

export function useSprintMutations(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: keys.sprints(projectId) });
    qc.invalidateQueries({ queryKey: keys.stories(projectId) });
  };
  return {
    create: useMutation({
      mutationFn: (payload: { name: string; goal?: string }) =>
        sprintService.create({ ...payload, projectId }),
      onSuccess: invalidate,
    }),
    start: useMutation({ mutationFn: (id: string) => sprintService.start(id), onSuccess: invalidate }),
    complete: useMutation({ mutationFn: (id: string) => sprintService.complete(id), onSuccess: invalidate }),
    remove: useMutation({ mutationFn: (id: string) => sprintService.remove(id), onSuccess: invalidate }),
  };
}

// --- Epics ---
export function useEpics(projectId: string) {
  return useQuery({
    queryKey: keys.epics(projectId),
    queryFn: () => epicService.list(projectId),
    enabled: !!projectId,
  });
}

export function useEpicMutations(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: keys.epics(projectId) });
  return {
    create: useMutation({
      mutationFn: (payload: { title: string; color?: string }) =>
        epicService.create({ ...payload, projectId }),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: (id: string) => epicService.remove(id), onSuccess: invalidate }),
  };
}

// --- Stories ---
export function useStories(projectId: string) {
  return useQuery({
    queryKey: keys.stories(projectId),
    queryFn: () => storyService.list(projectId),
    enabled: !!projectId,
  });
}

export function useStoryMutations(projectId: string) {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: keys.stories(projectId) });
  return {
    create: useMutation({
      mutationFn: (payload: Omit<StoryPayload, 'projectId'>) =>
        storyService.create({ ...payload, projectId }),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, payload }: { id: string; payload: Partial<StoryPayload> }) =>
        storyService.update(id, payload),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: (id: string) => storyService.remove(id), onSuccess: invalidate }),
  };
}
