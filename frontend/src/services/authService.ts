/**
 * Authentication service – thin wrappers around the FastAPI /auth/* endpoints.
 */
import apiClient from './apiClient';

export interface LoginPayload {
  email: string;
  password: string;
  role?: string;
  remember_me?: boolean;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  confirm_password: string;
  student_id: string;
  department: string;
  year: string;
  phone?: string;
  agree_terms: boolean;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  role: string;
  user: Record<string, unknown>;
}

export const authService = {
  async login(payload: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient.post('/auth/login', payload);
    return res.data;
  },

  async register(payload: RegisterPayload): Promise<AuthResponse> {
    const res = await apiClient.post('/auth/register', payload);
    return res.data;
  },

  async logout(refreshToken: string): Promise<void> {
    await apiClient.post('/auth/logout', { refresh_token: refreshToken });
  },

  async getMe(): Promise<Record<string, unknown>> {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },

  async forgotPassword(email: string): Promise<{ message: string }> {
    const res = await apiClient.post('/auth/forgot-password', { email });
    return res.data;
  },

  async resetPassword(token: string, newPassword: string, confirmPassword: string) {
    const res = await apiClient.post('/auth/reset-password', {
      token,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    return res.data;
  },

  async changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
    const res = await apiClient.post('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
      confirm_password: confirmPassword,
    });
    return res.data;
  },
};
