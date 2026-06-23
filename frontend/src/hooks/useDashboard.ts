import { useQuery } from '@tanstack/react-query';
import { dashboardService } from '../services/dashboard.service';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  data: () => ['dashboard', 'data'] as const,
};

export function useDashboard() {
  return useQuery({
    queryKey: dashboardKeys.data(),
    queryFn: () => dashboardService.get(),
    staleTime: 30_000,
    refetchInterval: 60_000, // auto-refresh every 60s
  });
}
