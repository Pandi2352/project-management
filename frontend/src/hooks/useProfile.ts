import { useMutation, useQueryClient } from '@tanstack/react-query';
import { profileService } from '../services/profile.service';
import { useAuth } from '../context/AuthContext';
import type { UserPreferences, NotificationPreferences } from '../types/users';

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  const { refreshUser } = useAuth();
  return useMutation({
    mutationFn: (payload: {
      name?: string;
      avatarUrl?: string;
      preferences?: UserPreferences;
      notificationPreferences?: NotificationPreferences;
    }) => profileService.update(payload),
    onSuccess: () => {
      refreshUser();
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}
