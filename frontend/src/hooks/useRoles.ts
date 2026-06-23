import { useQuery } from '@tanstack/react-query';
import { roleService } from '../services/role.service';

export function useRoles() {
  return useQuery({
    queryKey: ['roles'],
    queryFn: () => roleService.list(),
  });
}

export function usePermissionCatalogue() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: () => roleService.permissions(),
  });
}
