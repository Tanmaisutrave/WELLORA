import apiClient from './apiClient';

export const studentService = {
  async getDashboard() {
    const res = await apiClient.get('/students/dashboard');
    return res.data;
  },
  async getProfile() {
    const res = await apiClient.get('/students/profile');
    return res.data;
  },
  async updateProfile(payload: { name?: string; phone?: string; avatar?: string }) {
    const res = await apiClient.patch('/students/profile', payload);
    return res.data;
  },
  async updateNotificationPrefs(prefs: Record<string, boolean>) {
    const res = await apiClient.patch('/students/notification-preferences', prefs);
    return res.data;
  },
  async updatePrivacyPrefs(prefs: Record<string, boolean>) {
    const res = await apiClient.patch('/students/privacy-preferences', prefs);
    return res.data;
  },
};
