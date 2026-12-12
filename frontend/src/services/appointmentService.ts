import apiClient from './apiClient';
import type { Appointment } from '../types';

// Map backend snake_case → frontend camelCase
function mapAppointment(raw: Record<string, unknown>): Appointment {
  return {
    id: String(raw.id),
    studentId: String(raw.student_id),
    counsellorId: String(raw.counsellor_id ?? ''),
    counsellorName: (raw.counsellor_name as string) ?? '',
    studentName: (raw.student_name as string) ?? '',
    type: raw.type as Appointment['type'],
    status: raw.status as Appointment['status'],
    date: raw.date as string,
    time: raw.time as string,
    duration: raw.duration as number,
    location: raw.location as string | undefined,
    notes: raw.notes as string | undefined,
    createdAt: raw.created_at as string,
  };
}

export const appointmentService = {
  async list(params?: {
    status_filter?: string;
    apt_type?: string;
    page?: number;
    page_size?: number;
  }): Promise<{ items: Appointment[]; total: number; page: number }> {
    const res = await apiClient.get('/appointments/', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapAppointment),
    };
  },

  async get(id: number | string): Promise<Appointment> {
    const res = await apiClient.get(`/appointments/${id}`);
    return mapAppointment(res.data);
  },

  async book(payload: {
    counsellor_id: number;
    appointment_type: string;
    date: string;
    time: string;
    notes?: string;
    timezone?: string;
  }): Promise<Appointment> {
    const res = await apiClient.post('/appointments/', payload);
    return mapAppointment(res.data);
  },

  async cancel(id: number | string): Promise<{ message: string }> {
    const res = await apiClient.patch(`/appointments/${id}/cancel`);
    return res.data;
  },

  async reschedule(
    id: number | string,
    payload: { date: string; time: string; notes?: string; timezone?: string }
  ): Promise<Appointment> {
    const res = await apiClient.patch(`/appointments/${id}/reschedule`, payload);
    return mapAppointment(res.data);
  },

  async updateStatus(
    id: number | string,
    status: string,
    counsellorNotes?: string
  ): Promise<Appointment> {
    const res = await apiClient.patch(`/appointments/${id}/status`, {
      status,
      counsellor_notes: counsellorNotes,
    });
    return mapAppointment(res.data);
  },
};
