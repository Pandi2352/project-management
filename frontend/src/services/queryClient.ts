import { QueryClient } from '@tanstack/react-query';

/**
 * Shared QueryClient instance. Exported (rather than created inline in App.tsx)
 * so non-component code — e.g. the realtime socket handlers — can invalidate
 * queries directly.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
  },
});
