import axios, { AxiosError } from 'axios';
import { getToken, clearToken } from './authToken';
import { PUBLIC_AUTH_PATHS } from './endpoints';

/**
 * Common axios instance shared by every service in the app.
 * Base URL comes from VITE_API_BASE_URL (see .env), defaulting to the local
 * NestJS backend.
 */
export const baseURL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5000';

export const apiClient = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach the bearer token (if any) to every request.
apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// On 401 (expired/invalid token) clear the session and bounce to /login —
// except for the public auth endpoints, where a 401 is an expected result.
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? '';
    const isPublic = PUBLIC_AUTH_PATHS.some((p) => url.includes(p));
    if (
      error.response?.status === 401 &&
      !isPublic &&
      window.location.pathname !== '/login'
    ) {
      clearToken();
      window.location.assign('/login');
    }
    return Promise.reject(error);
  },
);

/**
 * Normalise an Axios error into a human-readable message. NestJS validation
 * errors arrive as `message: string | string[]` inside the response body.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (error instanceof AxiosError) {
    const data = error.response?.data as
      | { message?: string | string[] }
      | undefined;
    if (data?.message) {
      return Array.isArray(data.message)
        ? data.message.join(', ')
        : data.message;
    }
    if (error.code === 'ERR_NETWORK') {
      return 'Cannot reach the server. Is the backend running?';
    }
    return error.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}
