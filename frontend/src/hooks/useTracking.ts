import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  taskService,
  bugService,
} from '../services/tracking.service';
import type {
  TaskPayload,
  BugPayload,
} from '../types/tracking';

export const trackingKeys = {
  allTasks: ['tasks'] as const,
  projectTasks: (projectId: string) => ['tasks', 'project', projectId] as const,
  archivedTasks: (projectId: string) => ['tasks', 'archived', projectId] as const,
  allBugs: ['bugs'] as const,
  projectBugs: (projectId: string) => ['bugs', 'project', projectId] as const,
};

// Tasks Hooks
export function useTasks(projectId: string) {
  return useQuery({
    queryKey: trackingKeys.projectTasks(projectId),
    queryFn: () => taskService.list(projectId),
    enabled: !!projectId,
  });
}

export function useArchivedTasks(projectId: string, enabled = true) {
  return useQuery({
    queryKey: trackingKeys.archivedTasks(projectId),
    queryFn: () => taskService.list(projectId, { archived: true }),
    enabled: !!projectId && enabled,
  });
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: TaskPayload) => taskService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: trackingKeys.allTasks });
    },
  });
}

export function useUpdateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<TaskPayload>;
      projectId: string; // passed so we can invalidate properly
    }) => taskService.update(id, payload),
    onSuccess: () => {
      // refresh board + archived + backlog rollup
      queryClient.invalidateQueries({ queryKey: trackingKeys.allTasks });
    },
  });
}

export function useDeleteTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; projectId: string }) =>
      taskService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: trackingKeys.allTasks });
    },
  });
}

// Bugs Hooks
export function useBugs(projectId: string) {
  return useQuery({
    queryKey: trackingKeys.projectBugs(projectId),
    queryFn: () => bugService.list(projectId),
    enabled: !!projectId,
  });
}

export function useCreateBug() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BugPayload) => bugService.create(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: trackingKeys.projectBugs(variables.projectId),
      });
    },
  });
}

export function useUpdateBug() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<BugPayload>;
      projectId: string;
    }) => bugService.update(id, payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: trackingKeys.projectBugs(variables.projectId),
      });
    },
  });
}

export function useDeleteBug() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { id: string; projectId: string }) =>
      bugService.remove(id),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: trackingKeys.projectBugs(variables.projectId),
      });
    },
  });
}
