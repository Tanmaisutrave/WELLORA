/**
 * WELLORA Auth Store
 * ==================
 * Zustand store that owns authentication state.
 * Calls the real FastAPI backend through authService.
 *
 * Persistence: only { user, isAuthenticated, accessToken, refreshToken }
 * are written to localStorage. On app start, tokens are re-hydrated into
 * apiClient so the interceptor can use them without touching localStorage itself.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, UserRole } from '../types';
import { authService, type RegisterPayload } from '../services/authService';
import { setTokens, clearTokens } from '../services/apiClient';
import { useActivityStore } from './activityStore';
import { useNotificationStore } from './notificationStore';

// ---------------------------------------------------------------------------
// Helpers – map snake_case backend response → camelCase frontend types
// ---------------------------------------------------------------------------
function extractApiError(err: unknown, fallback: string): string {
  const axiosErr = err as {
    code?: string;
    message?: string;
    response?: { status?: number; data?: { detail?: unknown } };
  };
  if (!axiosErr?.response) {
    if (axiosErr?.code === 'ECONNABORTED') {
      return 'Request timed out. Please make sure the backend server is running.';
    }
    return 'Cannot reach the backend server. Please make sure the backend is running on port 8000.';
  }
  const detail = axiosErr.response.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const msgs = detail
      .map((item) => (typeof item === 'object' && item && 'msg' in item ? String((item as { msg: unknown }).msg) : ''))
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(' ');
  }
  if ((axiosErr.response.status ?? 0) >= 500) {
    return 'Backend server error. Please check the database connection and migrations.';
  }
  return fallback;
}

function mapBackendUser(raw: Record<string, unknown>): User {
  return {
    id: String(raw.id),                      // backend returns integer; frontend expects string
    email: raw.email as string,
    name: raw.name as string,
    role: raw.role as UserRole,
    avatar: raw.avatar as string | undefined,
    phone: raw.phone as string | undefined,
    createdAt: raw.created_at as string,
    isActive: raw.is_active as boolean,
    // Student-specific
    studentId: raw.student_id as string | undefined,
    department: raw.department as string | undefined,
    year: raw.year as string | undefined,
    // Counsellor-specific extras stored directly on user for DashboardHeader access
    ...(raw.role === 'counsellor' && {
      title: raw.title,
      bio: raw.bio,
      experience: raw.experience,
      qualifications: raw.qualifications,
      specialisations: raw.specialisations,
      languages: raw.languages,
      location: raw.location,
      availabilityStatus: raw.availability_status,
      rating: raw.rating,
      totalSessions: raw.total_sessions,
    }),
    // Student-specific extras
    ...(raw.role === 'student' && {
      wellbeingScore: raw.wellbeing_score,
    }),
  } as User;
}

// ---------------------------------------------------------------------------
// Store shape
// ---------------------------------------------------------------------------
interface AuthStore {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  accessToken: string | null;
  refreshToken: string | null;

  login: (email: string, password: string, role?: UserRole) => Promise<{ success: boolean; error?: string }>;
  register: (payload: RegisterPayload) => Promise<{ success: boolean; error?: string }>;
  refreshUser: () => Promise<void>;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  setTokens: (access: string, refresh: string) => void;
  hydrateTokens: () => void;    // called once on app mount
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      accessToken: null,
      refreshToken: null,

      // -----------------------------------------------------------------------
      // Login
      // -----------------------------------------------------------------------
      login: async (email, password, role) => {
        set({ isLoading: true });
        try {
          const data = await authService.login({ email, password, role });
          const user = mapBackendUser(data.user as Record<string, unknown>);

          if (role && user.role !== role) {
            set({ isLoading: false });
            return { success: false, error: `This account is not registered as ${role}.` };
          }

          setTokens(data.access_token, data.refresh_token);
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          });
          return { success: true };
        } catch (err: unknown) {
          const msg = extractApiError(
            err,
            'Invalid email or password. Please check your credentials.'
          );
          set({ isLoading: false });
          return { success: false, error: msg };
        }
      },

      // -----------------------------------------------------------------------
      // Register
      // -----------------------------------------------------------------------
      register: async (payload) => {
        set({ isLoading: true });
        try {
          const data = await authService.register(payload);
          const user = mapBackendUser(data.user as Record<string, unknown>);
          setTokens(data.access_token, data.refresh_token);
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          });
          return { success: true };
        } catch (err: unknown) {
          const msg = extractApiError(err, 'Registration failed. Please try again.');
          set({ isLoading: false });
          return { success: false, error: msg };
        }
      },

      // -----------------------------------------------------------------------
      // Refresh current user profile from /auth/me
      // -----------------------------------------------------------------------
      refreshUser: async () => {
        try {
          const raw = await authService.getMe();
          const user = mapBackendUser(raw);
          set({ user });
        } catch {
          // Handled by apiClient interceptor on 401
        }
      },

      // -----------------------------------------------------------------------
      // Logout
      // -----------------------------------------------------------------------
      logout: () => {
        const { refreshToken } = get();
        if (refreshToken) {
          // Fire-and-forget – best effort revocation
          authService.logout(refreshToken).catch(() => {});
        }
        clearTokens();
        useActivityStore.getState().reset();
        useNotificationStore.getState().reset();
        set({ user: null, isAuthenticated: false, accessToken: null, refreshToken: null });
      },

      // -----------------------------------------------------------------------
      // Update user fields locally (for profile save)
      // -----------------------------------------------------------------------
      updateUser: (updates) => {
        const current = get().user;
        if (current) set({ user: { ...current, ...updates } });
      },

      // -----------------------------------------------------------------------
      // Store new tokens after a silent refresh
      // -----------------------------------------------------------------------
      setTokens: (access, refresh) => {
        setTokens(access, refresh);
        set({ accessToken: access, refreshToken: refresh });
      },

      // -----------------------------------------------------------------------
      // Re-inject persisted tokens into the apiClient on app start
      // -----------------------------------------------------------------------
      hydrateTokens: () => {
        const { accessToken, refreshToken } = get();
        if (accessToken && refreshToken) {
          setTokens(accessToken, refreshToken);
        }
      },
    }),
    {
      name: 'wellora-auth',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    }
  )
);
