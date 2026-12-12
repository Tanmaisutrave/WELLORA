import apiClient from './apiClient';

export const adminService = {
  async getDashboard() {
    const res = await apiClient.get('/admin/dashboard');
    return res.data;
  },
  async listUsers(params?: Record<string, string | number>) {
    const res = await apiClient.get('/admin/users', { params });
    return res.data;
  },
  async createUser(payload: Record<string, unknown>) {
    const res = await apiClient.post('/admin/users', payload);
    return res.data;
  },
  async setUserStatus(userId: number | string, isActive: boolean) {
    const res = await apiClient.patch(`/admin/users/${userId}/status`, {
      is_active: isActive,
    });
    return res.data;
  },
  async deleteUser(userId: number | string) {
    const res = await apiClient.delete(`/admin/users/${userId}`);
    return res.data;
  },
  async getAuditLogs(params?: Record<string, string | number>) {
    const res = await apiClient.get('/admin/audit-logs', { params });
    return res.data;
  },
  async exportAuditCsv(): Promise<Blob> {
    const res = await apiClient.get('/admin/audit-logs/export-csv', {
      responseType: 'blob',
    });
    return res.data;
  },
};
