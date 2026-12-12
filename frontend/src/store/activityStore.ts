/**
 * Activity store – backed by the real API.
 * No longer persists mock data to localStorage.
 */
import { create } from 'zustand';
import type { Activity } from '../types';
import { activityService } from '../services/activityService';

interface ActivityStore {
  activities: Activity[];
  isLoading: boolean;
  total: number;

  fetchActivities: (params?: Record<string, string | number>) => Promise<void>;
  markComplete: (id: string) => Promise<void>;
  reset: () => void;
}

export const useActivityStore = create<ActivityStore>((set, get) => ({
  activities: [],
  isLoading: false,
  total: 0,

  fetchActivities: async (params) => {
    set({ isLoading: true });
    try {
      const data = await activityService.getMyActivities(params);
      set({ activities: data.items, total: data.total, isLoading: false });
    } catch {
      set({ isLoading: false });
    }
  },

  markComplete: async (id) => {
    // Optimistic update
    set((state) => ({
      activities: state.activities.map((a) =>
        a.id === id ? { ...a, status: 'completed' as const } : a
      ),
    }));
    try {
      await activityService.completeActivity(id);
    } catch {
      // Revert by re-fetching
      get().fetchActivities();
    }
  },

  reset: () => set({ activities: [], total: 0 }),
}));
