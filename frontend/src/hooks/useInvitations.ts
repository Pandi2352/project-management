import { useMutation, useQueryClient } from '@tanstack/react-query';
import { invitationService } from '../services/invitation.service';
import { userKeys } from './useUsers';

export function useCreateInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ email, role, name }: { email: string; role: string; name?: string }) =>
      invitationService.create(email, role, name),
    onSuccess: () => {
      // A new invite shows up as an INVITED user once accepted; refresh stats.
      queryClient.invalidateQueries({ queryKey: userKeys.all });
    },
  });
}
