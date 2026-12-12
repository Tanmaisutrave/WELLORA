import apiClient from './apiClient';
import type { MoodEntry } from '../types';

const MOOD_LABELS: Record<number, MoodEntry['label']> = {
  1: 'Very Low', 2: 'Low', 3: 'Okay', 4: 'Good', 5: 'Excellent',
};

function mapMood(raw: Record<string, unknown>): MoodEntry {
  return {
    id: String(raw.id),
    studentId: String(raw.student_id),
    date: raw.date as string,
    mood: raw.mood as MoodEntry['mood'],
    label: (raw.label as MoodEntry['label']) ?? MOOD_LABELS[raw.mood as number],
    notes: raw.notes as string | undefined,
    factors: raw.factors as string[] | undefined,
  };
}

export const moodService = {
  async list(days = 30): Promise<MoodEntry[]> {
    const res = await apiClient.get('/mood/', { params: { days } });
    return (res.data as Record<string, unknown>[]).map(mapMood);
  },

  async log(payload: {
    date: string;
    mood: number;
    notes?: string;
    factors?: string[];
  }): Promise<MoodEntry> {
    const res = await apiClient.post('/mood/', payload);
    return mapMood(res.data);
  },

  async trend(days = 17): Promise<{ date: string; mood: number; label: string }[]> {
    const res = await apiClient.get('/mood/trend', { params: { days } });
    return res.data;
  },

  async delete(id: number | string): Promise<void> {
    await apiClient.delete(`/mood/${id}`);
  },
};
