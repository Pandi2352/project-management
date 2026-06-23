import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  projectService,
  type ProjectPayload,
  type ProjectQuery,
} from '../services/project.service';

export const projectKeys = {
  all: ['projects'] as const,
  list: (query: ProjectQuery) => ['projects', 'list', query] as const,
  stats: (assigneeId?: string) => ['projects', 'stats', assigneeId] as const,
  detail: (id: string) => ['projects', 'detail', id] as const,
};

/** Paginated, filtered project list. Refetches whenever the query changes. */
export function useProjects(query: ProjectQuery) {
  return useQuery({
    queryKey: projectKeys.list(query),
    queryFn: () => projectService.list(query),
    placeholderData: (prev) => prev, // keep previous page visible while fetching
  });
}

/** Global dashboard counts (whole dataset, independent of list filters). */
export function useProjectStats(assigneeId?: string) {
  return useQuery({
    queryKey: projectKeys.stats(assigneeId),
    queryFn: () => projectService.stats(assigneeId),
  });
}

/** Fetch a single project by id (used for the quick-panel deep link). */
export function useProject(id: string | null) {
  return useQuery({
    queryKey: projectKeys.detail(id ?? ''),
    queryFn: () => projectService.getOne(id as string),
    enabled: !!id,
  });
}

export function useCreateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: ProjectPayload) => projectService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useUpdateProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<ProjectPayload>;
    }) => projectService.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}

export function useDeleteProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => projectService.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: projectKeys.all });
    },
  });
}
