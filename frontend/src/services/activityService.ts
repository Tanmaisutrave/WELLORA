import apiClient from './apiClient';
import type { Activity, Achievement } from '../types';

function mapActivity(raw: Record<string, unknown>): Activity {
  return {
    id: String(raw.id),
    studentId: String(raw.student_id),
    type: raw.type as Activity['type'],
    title: raw.title as string,
    description: (raw.description as string) ?? '',
    status: raw.status as Activity['status'],
    date: raw.date as string,
    duration: raw.duration as number | undefined,
    category: raw.category as string | undefined,
    relatedId: raw.related_id as string | undefined,
    points: raw.points as number | undefined,
    isSelfReported: raw.is_self_reported as boolean | undefined,
    createdAt: raw.created_at as string,
  };
}

function mapAchievement(raw: Record<string, unknown>): Achievement {
  return {
    id: String(raw.id),
    title: raw.title as string,
    description: raw.description as string,
    icon: raw.icon as string,
    category: raw.category as string,
    earnedAt: raw.earned_at as string | undefined,
    isEarned: raw.is_earned as boolean,
  };
}

export const activityService = {
  async getMyActivities(params?: Record<string, string | number>) {
    const res = await apiClient.get('/activities/my', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapActivity),
    };
  },

  async getMySummary() {
    const res = await apiClient.get('/activities/my/summary');
    return res.data;
  },

  async completeActivity(id: number | string): Promise<Activity> {
    const res = await apiClient.patch(`/activities/my/${id}/complete`);
    return mapActivity(res.data);
  },

  async logSelfHelp(payload: {
    title: string;
    description?: string;
    category?: string;
    duration_minutes?: number;
    related_id?: string;
  }): Promise<Activity> {
    const res = await apiClient.post('/activities/my/self-help', payload);
    return mapActivity(res.data);
  },

  async getMyAchievements(): Promise<Achievement[]> {
    const res = await apiClient.get('/activities/my/achievements');
    return (res.data as Record<string, unknown>[]).map(mapAchievement);
  },

  async getAdminStats(params?: Record<string, string>) {
    const res = await apiClient.get('/activities/admin/stats', { params });
    return res.data;
  },

  async getAdminList(params?: Record<string, string | number>) {
    const res = await apiClient.get('/activities/admin/list', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapActivity),
    };
  },

  async exportCsv(params?: Record<string, string>): Promise<Blob> {
    const res = await apiClient.get('/activities/admin/export-csv', {
      params,
      responseType: 'blob',
    });
    return res.data;
  },
};
