import apiClient from './apiClient';
import type { Counsellor } from '../types';

export type AvailabilityPeriod = 'morning' | 'afternoon' | 'evening';

export interface PeriodAvailability {
  period: AvailabilityPeriod;
  start_time: string;
  end_time: string;
  is_enabled: boolean;
}

export interface WeekdayAvailability {
  day_of_week: number;
  day_name: string;
  is_active: boolean;
  periods: PeriodAvailability[];
}

export interface UnavailableDateItem {
  id: number;
  date: string;
  reason?: string | null;
}

export interface CounsellorWeeklyAvailability {
  counsellor_id: number;
  timezone: string;
  is_configured: boolean;
  days: WeekdayAvailability[];
  unavailable_dates: UnavailableDateItem[];
}

export interface AvailableSlotItem {
  time: string;
  end_time: string;
  period: AvailabilityPeriod;
  counsellor_date: string;
  counsellor_time: string;
  available: boolean;
}

export interface AvailableSlotsResponse {
  counsellor_id: number;
  date: string;
  appointment_type: string;
  duration_minutes: number;
  timezone: string;
  counsellor_timezone: string;
  is_available_day: boolean;
  is_unavailable_date: boolean;
  unavailable_reason?: string | null;
  slots: AvailableSlotItem[];
}

function mapCounsellor(raw: Record<string, unknown>): Counsellor {
  return {
    // Appointment booking & chat endpoints expect CounsellorProfile.id
    id: String(raw.counsellor_profile_id ?? raw.id),
    userId: String(raw.user_id ?? raw.id),
    email: (raw.email as string) ?? '',
    name: raw.name as string,
    role: 'counsellor',
    avatar: raw.avatar as string | undefined,
    phone: raw.phone as string | undefined,
    createdAt: raw.created_at as string,
    isActive: raw.is_active as boolean,
    title: raw.title as string,
    bio: (raw.bio as string) ?? '',
    experience: raw.experience as number,
    qualifications: (raw.qualifications as string[]) ?? [],
    specialisations: (raw.specialisations as string[]) ?? [],
    languages: (raw.languages as string[]) ?? [],
    location: (raw.location as string) ?? '',
    availabilityStatus: raw.availability_status as Counsellor['availabilityStatus'],
    rating: raw.rating as number,
    totalSessions: raw.total_sessions as number,
  };
}

export const counsellorService = {
  async getDashboard() {
    const res = await apiClient.get('/counsellors/dashboard');
    return res.data;
  },
  async getProfile() {
    const res = await apiClient.get('/counsellors/profile');
    return res.data;
  },
  async updateProfile(payload: {
    bio?: string;
    phone?: string;
    availability_status?: string;
  }) {
    const res = await apiClient.patch('/counsellors/profile', payload);
    return res.data;
  },
  async getAvailability(): Promise<CounsellorWeeklyAvailability> {
    const res = await apiClient.get<CounsellorWeeklyAvailability>('/counsellors/availability');
    return res.data;
  },
  async saveAvailability(payload: {
    timezone: string;
    days: Array<{
      day_of_week: number;
      is_active: boolean;
      periods: PeriodAvailability[];
    }>;
  }): Promise<CounsellorWeeklyAvailability> {
    const res = await apiClient.put<CounsellorWeeklyAvailability>('/counsellors/availability', payload);
    return res.data;
  },
  async toggleAvailabilityPeriod(payload: {
    day_of_week?: number;
    period: AvailabilityPeriod;
    is_enabled: boolean;
    start_time?: string;
    end_time?: string;
    is_active?: boolean;
  }): Promise<CounsellorWeeklyAvailability> {
    const res = await apiClient.patch<CounsellorWeeklyAvailability>('/counsellors/availability/periods', payload);
    return res.data;
  },
  async addUnavailableDate(payload: { date: string; reason?: string }): Promise<UnavailableDateItem> {
    const res = await apiClient.post<UnavailableDateItem>('/counsellors/availability/unavailable-dates', payload);
    return res.data;
  },
  async removeUnavailableDate(leaveId: number): Promise<{ message: string }> {
    const res = await apiClient.delete<{ message: string }>(`/counsellors/availability/unavailable-dates/${leaveId}`);
    return res.data;
  },
  async getAvailableSlots(
    counsellorId: string | number,
    date: string,
    appointmentType: string = 'face-to-face',
    tz?: string,
  ): Promise<AvailableSlotsResponse> {
    const res = await apiClient.get<AvailableSlotsResponse>(
      `/counsellors/${counsellorId}/available-slots`,
      {
        params: {
          date,
          appointment_type: appointmentType,
          ...(tz ? { tz } : {}),
        },
      },
    );
    return res.data;
  },
  async getSessions(params?: { apt_status?: string; page?: number; page_size?: number }) {
    const res = await apiClient.get('/counsellors/sessions', { params });
    return res.data;
  },
  async getCalendar(month?: string) {
    const res = await apiClient.get('/counsellors/calendar', {
      params: month ? { month } : undefined,
    });
    return res.data as Record<string, unknown>[];
  },
  async listAll(): Promise<Counsellor[]> {
    const res = await apiClient.get('/counsellors/');
    return (res.data as Record<string, unknown>[]).map(mapCounsellor);
  },
  async getLocations() {
    const res = await apiClient.get('/counselling/locations');
    return res.data;
  },
  async getAvailable(): Promise<Counsellor[]> {
    const res = await apiClient.get('/counselling/available-counsellors');
    return (res.data as Record<string, unknown>[]).map(mapCounsellor);
  },
};
