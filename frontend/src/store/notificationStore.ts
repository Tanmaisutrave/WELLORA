/**
 * Notification store – backed by the real FastAPI /notifications endpoints.
 * Handles concurrent request sequencing, strict read-state transitions,
 * unread-count polling, error state, and deletion.
 */
import { create } from 'zustand';
import type { Notification } from '../types';
import { notificationService } from '../services/notificationService';
import { getApiErrorMessage } from '../services/apiClient';

interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  isMarkingAllRead: boolean;
  deletingIds: string[];
  error: string | null;

  fetchNotifications: (userId?: string) => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<boolean>;
  markAllAsRead: (userId?: string) => Promise<boolean>;
  deleteNotification: (id: string) => Promise<boolean>;

  getUnreadCount: (userId?: string) => number;
  getUserNotifications: (userId?: string) => Notification[];
  reset: () => void;
}

let stateVersion = 0;
let activeFetchId = 0;
let activeUnreadId = 0;
const inFlightReadIds = new Set<string>();
const inFlightDeleteIds = new Set<string>();

function sortNewestFirst(items: Notification[]): Notification[] {
  return [...items].sort((a, b) => {
    const tA = Date.parse(a.createdAt);
    const tB = Date.parse(b.createdAt);
    const validA = !Number.isNaN(tA);
    const validB = !Number.isNaN(tB);
    if (validA && validB && tA !== tB) return tB - tA;
    if (validA !== validB) return validB ? 1 : -1;
    return Number(b.id) - Number(a.id);
  });
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  isMarkingAllRead: false,
  deletingIds: [],
  error: null,

  fetchNotifications: async () => {
    const requestId = ++activeFetchId;
    const versionAtStart = stateVersion;
    set({ isLoading: true, error: null });
    try {
      const data = await notificationService.list({ page_size: 50 });
      if (requestId !== activeFetchId || versionAtStart !== stateVersion) {
        return;
      }
      set({
        notifications: data.items,
        unreadCount: data.unread,
        isLoading: false,
        error: null,
      });
    } catch (err: unknown) {
      if (requestId !== activeFetchId || versionAtStart !== stateVersion) {
        return;
      }
      set({
        isLoading: false,
        error: getApiErrorMessage(err, 'Unable to load notifications.'),
      });
    }
  },

  fetchUnreadCount: async () => {
    const requestId = ++activeUnreadId;
    const versionAtStart = stateVersion;
    try {
      const unread = await notificationService.getUnreadCount();
      if (requestId !== activeUnreadId || versionAtStart !== stateVersion) {
        return;
      }
      const prevUnread = get().unreadCount;
      set({ unreadCount: unread });
      if (unread !== prevUnread) {
        await get().fetchNotifications();
      }
    } catch {
      // Background polling failures should not wipe loaded notifications.
    }
  },

  markAsRead: async (id) => {
    const target = get().notifications.find((n) => n.id === id);
    if (!target || target.isRead || inFlightReadIds.has(id)) {
      return false;
    }

    inFlightReadIds.add(id);
    const versionAtStart = stateVersion;
    try {
      await notificationService.markRead(id);
      if (versionAtStart !== stateVersion) {
        return false;
      }
      stateVersion += 1;
      set((state) => {
        const current = state.notifications.find((n) => n.id === id);
        if (!current || current.isRead) {
          return state;
        }
        return {
          notifications: state.notifications.map((n) =>
            n.id === id ? { ...n, isRead: true } : n
          ),
          unreadCount: Math.max(0, state.unreadCount - 1),
          error: null,
        };
      });
      return true;
    } catch (err: unknown) {
      if (versionAtStart === stateVersion) {
        set({ error: getApiErrorMessage(err, 'Failed to mark notification as read.') });
      }
      return false;
    } finally {
      inFlightReadIds.delete(id);
    }
  },

  markAllAsRead: async () => {
    if (get().isMarkingAllRead) {
      return false;
    }
    const versionAtStart = stateVersion;
    set({ isMarkingAllRead: true, error: null });
    try {
      await notificationService.markAllRead();
      if (versionAtStart !== stateVersion) {
        set({ isMarkingAllRead: false });
        return false;
      }
      stateVersion += 1;
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
        isMarkingAllRead: false,
        error: null,
      }));
      return true;
    } catch (err: unknown) {
      if (versionAtStart === stateVersion) {
        set({
          isMarkingAllRead: false,
          error: getApiErrorMessage(err, 'Failed to mark all notifications as read.'),
        });
      }
      return false;
    }
  },

  deleteNotification: async (id) => {
    if (inFlightDeleteIds.has(id)) {
      return false;
    }
    inFlightDeleteIds.add(id);
    const versionAtStart = stateVersion;
    set((state) => ({
      deletingIds: [...state.deletingIds, id],
      error: null,
    }));

    try {
      await notificationService.delete(id);
      if (versionAtStart !== stateVersion) {
        return false;
      }
      stateVersion += 1;
      set((state) => {
        const target = state.notifications.find((n) => n.id === id);
        const remaining = state.notifications.filter((n) => n.id !== id);
        const wasUnread = Boolean(target && !target.isRead);
        return {
          notifications: remaining,
          unreadCount: wasUnread ? Math.max(0, state.unreadCount - 1) : state.unreadCount,
          deletingIds: state.deletingIds.filter((item) => item !== id),
          error: null,
        };
      });
      return true;
    } catch (err: unknown) {
      if (versionAtStart === stateVersion) {
        set((state) => ({
          deletingIds: state.deletingIds.filter((item) => item !== id),
          error: getApiErrorMessage(err, 'Failed to delete notification.'),
        }));
      }
      return false;
    } finally {
      inFlightDeleteIds.delete(id);
    }
  },

  getUnreadCount: () => get().unreadCount,

  getUserNotifications: () => sortNewestFirst(get().notifications),

  reset: () => {
    stateVersion += 1;
    activeFetchId += 1;
    activeUnreadId += 1;
    inFlightReadIds.clear();
    inFlightDeleteIds.clear();
    set({
      notifications: [],
      unreadCount: 0,
      isLoading: false,
      isMarkingAllRead: false,
      deletingIds: [],
      error: null,
    });
  },
}));
