import apiClient from './apiClient';
import type { Workshop } from '../types';

function mapWorkshop(raw: Record<string, unknown>): Workshop & { registrationStatus?: string } {
  return {
    id: String(raw.id),
    title: raw.title as string,
    description: (raw.description as string) ?? '',
    facilitator: raw.facilitator as string,
    category: raw.category as Workshop['category'],
    date: raw.date as string,
    time: raw.time as string,
    duration: raw.duration as number,
    location: raw.location as string,
    mode: raw.mode as Workshop['mode'],
    capacity: raw.capacity as number,
    registered: raw.registered as number,
    status: raw.status as Workshop['status'],
    tags: (raw.tags as string[]) ?? [],
    imageUrl: raw.image_url as string | undefined,
    registrationStatus: raw.registration_status as string | undefined,
  };
}

export const workshopService = {
  async list(params?: Record<string, string | number>) {
    const res = await apiClient.get('/workshops/', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapWorkshop),
    };
  },
  async get(id: number | string) {
    const res = await apiClient.get(`/workshops/${id}`);
    return mapWorkshop(res.data);
  },
  async register(id: number | string): Promise<{ message: string; status: string }> {
    const res = await apiClient.post(`/workshops/${id}/register`);
    return res.data;
  },
  async unregister(id: number | string): Promise<{ message: string }> {
    const res = await apiClient.delete(`/workshops/${id}/register`);
    return res.data;
  },
  async create(payload: Record<string, unknown>) {
    const res = await apiClient.post('/workshops/', payload);
    return mapWorkshop(res.data);
  },
  async update(id: number | string, payload: Record<string, unknown>) {
    const res = await apiClient.patch(`/workshops/${id}`, payload);
    return mapWorkshop(res.data);
  },
  async archive(id: number | string): Promise<{ message: string }> {
    const res = await apiClient.delete(`/workshops/${id}`);
    return res.data;
  },
};
