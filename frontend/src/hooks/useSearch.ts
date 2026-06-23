import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { searchService, type SearchCriteria } from '../services/search.service';
import {
  savedFiltersService,
  type CreateSavedFilterPayload,
} from '../services/savedFilters.service';

export const searchKeys = {
  tasks: (c: SearchCriteria) => ['search', 'tasks', c] as const,
  bugs: (c: SearchCriteria) => ['search', 'bugs', c] as const,
};

export function useTaskSearch(criteria: SearchCriteria, enabled = true) {
  return useQuery({
    queryKey: searchKeys.tasks(criteria),
    queryFn: () => searchService.tasks(criteria),
    enabled,
    placeholderData: (prev) => prev,
  });
}

export function useBugSearch(criteria: SearchCriteria, enabled = true) {
  return useQuery({
    queryKey: searchKeys.bugs(criteria),
    queryFn: () => searchService.bugs(criteria),
    enabled,
    placeholderData: (prev) => prev,
  });
}

export const savedFilterKeys = {
  all: ['saved-filters'] as const,
};

export function useSavedFilters() {
  return useQuery({
    queryKey: savedFilterKeys.all,
    queryFn: () => savedFiltersService.list(),
  });
}

export function useCreateSavedFilter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSavedFilterPayload) => savedFiltersService.create(payload),
    onSuccess: () => qc.invalidateQueries({ queryKey: savedFilterKeys.all }),
  });
}

export function useDeleteSavedFilter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => savedFiltersService.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: savedFilterKeys.all }),
  });
}
