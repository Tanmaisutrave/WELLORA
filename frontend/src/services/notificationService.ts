import apiClient from './apiClient';
import type { Notification } from '../types';

function mapNotification(raw: Record<string, unknown>): Notification {
  return {
    id: String(raw.id),
    userId: String(raw.user_id),
    title: raw.title as string,
    message: raw.message as string,
    category: raw.category as Notification['category'],
    isRead: raw.is_read as boolean,
    createdAt: raw.created_at as string,
    actionUrl: raw.action_url as string | undefined,
    relatedId: raw.related_id as string | undefined,
  };
}

export const notificationService = {
  async list(params?: {
    unread_only?: boolean;
    page?: number;
    page_size?: number;
  }): Promise<{ items: Notification[]; total: number; unread: number }> {
    const res = await apiClient.get('/notifications/', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapNotification),
    };
  },

  async getUnreadCount(): Promise<number> {
    const res = await apiClient.get<{ unread: number }>('/notifications/unread-count');
    return typeof res.data?.unread === 'number' ? res.data.unread : 0;
  },

  async markRead(id: number | string): Promise<void> {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  async markAllRead(): Promise<void> {
    await apiClient.patch('/notifications/mark-all-read');
  },

  async delete(id: number | string): Promise<void> {
    await apiClient.delete(`/notifications/${id}`);
  },
};
