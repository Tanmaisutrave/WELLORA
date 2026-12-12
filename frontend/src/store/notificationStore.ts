/**
 * Notification store – backed by the real API.
 * Loaded lazily when first accessed; refetched on mark-read actions.
 */
import { create } from 'zustand';
import type { Notification } from '../types';
import { notificationService } from '../services/notificationService';

interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;

  // Load from API (called by DashboardHeader and Notifications page)
  fetchNotifications: (userId?: string) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: (userId?: string) => Promise<void>;

  // Synchronous helpers for DashboardHeader display
  getUnreadCount: (userId: string) => number;
  getUserNotifications: (userId: string) => Notification[];
  reset: () => void;
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const data = await notificationService.list({ page_size: 50 });
      set({
        notifications: data.items,
        unreadCount: data.unread,
        isLoading: false,
      });
    } catch {
      set({ isLoading: false });
    }
  },

  markAsRead: async (id) => {
    // Optimistic update
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, isRead: true } : n
      ),
      unreadCount: Math.max(0, state.unreadCount - 1),
    }));
    try {
      await notificationService.markRead(id);
    } catch {
      // Revert on failure by re-fetching
      get().fetchNotifications();
    }
  },

  markAllAsRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
      unreadCount: 0,
    }));
    try {
      await notificationService.markAllRead();
    } catch {
      get().fetchNotifications();
    }
  },

  getUnreadCount: () => get().unreadCount,

  getUserNotifications: () =>
    [...get().notifications].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),

  reset: () => set({ notifications: [], unreadCount: 0, isLoading: false }),
}));
