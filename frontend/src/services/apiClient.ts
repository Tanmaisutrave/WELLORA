/**
 * WELLORA API Client
 * ==================
 * Central Axios instance. Tokens are managed by the authStore and exposed
 * through two plain module-level getters so this module stays decoupled from
 * Zustand (avoids circular-import issues with the store importing apiClient).
 *
 * Token wiring:
 *   authStore calls setTokens() after every successful login / token refresh.
 *   authStore calls clearTokens() on logout.
 *   The request interceptor reads from the in-memory tokenState.
 */
import axios, { AxiosInstance } from 'axios';

export const BASE_URL =
  import.meta.env?.VITE_API_URL ?? 'http://localhost:8000/api/v1';

interface ApiErrorPayload {
  detail?: string | Array<{ msg?: string }>;
}

/**
 * Safely extract a human-readable error message from an Axios or unknown error.
 */
export function getApiErrorMessage(
  err: unknown,
  fallback = 'An error occurred. Please try again.',
): string {
  if (axios.isAxiosError<ApiErrorPayload>(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === 'string' && detail.trim()) return detail;
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0]?.msg;
      if (typeof first === 'string' && first.trim()) return first;
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

// ---------------------------------------------------------------------------
// In-memory token store (not in localStorage directly – avoids XSS leakage
// of long-lived token; authStore persists what it needs separately)
// ---------------------------------------------------------------------------
interface TokenState {
  accessToken: string | null;
  refreshToken: string | null;
}

const tokenState: TokenState = { accessToken: null, refreshToken: null };

export function setTokens(access: string, refresh: string) {
  tokenState.accessToken = access;
  tokenState.refreshToken = refresh;
}

export function clearTokens() {
  tokenState.accessToken = null;
  tokenState.refreshToken = null;
}

export function getAccessToken() {
  return tokenState.accessToken;
}

// ---------------------------------------------------------------------------
// Axios instance
// ---------------------------------------------------------------------------
export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

// ---------------------------------------------------------------------------
// Request interceptor – attach access token
// ---------------------------------------------------------------------------
apiClient.interceptors.request.use((config) => {
  if (tokenState.accessToken) {
    config.headers.Authorization = `Bearer ${tokenState.accessToken}`;
  }
  return config;
});

// ---------------------------------------------------------------------------
// Response interceptor – transparent token refresh on 401
// ---------------------------------------------------------------------------
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null) {
  failedQueue.forEach((p) => {
    if (error) p.reject(error);
    else p.resolve(token!);
  });
  failedQueue = [];
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const reqUrl: string = originalRequest?.url ?? '';
    const isAuthEndpoint =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/register') ||
      reqUrl.includes('/auth/refresh');

    if (error.response?.status !== 401 || !originalRequest || originalRequest._retry || isAuthEndpoint) {
      return Promise.reject(error);
    }

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        originalRequest._retry = true;
        originalRequest.headers.Authorization = `Bearer ${token}`;
        return apiClient(originalRequest);
      });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      if (!tokenState.refreshToken) throw new Error('No refresh token available');

      const res = await axios.post(`${BASE_URL}/auth/refresh`, {
        refresh_token: tokenState.refreshToken,
      });

      const { access_token, refresh_token } = res.data;
      setTokens(access_token, refresh_token);

      // Let authStore know about the new tokens (dynamic import avoids circular dep)
      const { useAuthStore } = await import('../store/authStore');
      useAuthStore.getState().setTokens(access_token, refresh_token);

      processQueue(null, access_token);
      originalRequest.headers.Authorization = `Bearer ${access_token}`;
      return apiClient(originalRequest);
    } catch (refreshError) {
      processQueue(refreshError, null);
      clearTokens();

      // Force logout via authStore and notify user if they had an active session
      const { useAuthStore } = await import('../store/authStore');
      const wasAuthed = useAuthStore.getState().isAuthenticated;
      useAuthStore.getState().logout();
      if (wasAuthed) {
        const { toast } = await import('../store/toastStore');
        toast.warning('Session expired', 'Please sign in again to continue.');
      }

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  }
);

export default apiClient;
