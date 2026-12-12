import apiClient from './apiClient';
import type { ContactEnquiry, ContactEnquiryStatus } from '../types';

export interface ContactSubmitPayload {
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}

export interface ContactSubmitResponse {
  id: number;
  status: ContactEnquiryStatus;
  message: string;
  created_at: string;
}

function mapEnquiry(raw: Record<string, unknown>): ContactEnquiry {
  return {
    id: String(raw.id),
    name: raw.name as string,
    email: raw.email as string,
    phone: (raw.phone as string | null) ?? undefined,
    subject: raw.subject as string,
    message: raw.message as string,
    status: raw.status as ContactEnquiryStatus,
    adminResponse: (raw.admin_response as string | null) ?? undefined,
    respondedById: raw.responded_by_id != null ? String(raw.responded_by_id) : undefined,
    respondedAt: (raw.responded_at as string | null) ?? undefined,
    createdAt: raw.created_at as string,
    updatedAt: raw.updated_at as string,
  };
}

export const contactService = {
  async submit(payload: ContactSubmitPayload): Promise<ContactSubmitResponse> {
    const res = await apiClient.post('/contact/', payload);
    return res.data;
  },

  async listAdmin(params?: {
    status_filter?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }): Promise<{
    items: ContactEnquiry[];
    total: number;
    page: number;
    page_size: number;
    counts: Record<ContactEnquiryStatus, number>;
  }> {
    const res = await apiClient.get('/contact/admin', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapEnquiry),
    };
  },

  async getAdmin(id: number | string): Promise<ContactEnquiry> {
    const res = await apiClient.get(`/contact/admin/${id}`);
    return mapEnquiry(res.data);
  },

  async updateAdmin(
    id: number | string,
    payload: { status?: ContactEnquiryStatus; admin_response?: string }
  ): Promise<ContactEnquiry> {
    const res = await apiClient.patch(`/contact/admin/${id}`, payload);
    return mapEnquiry(res.data);
  },
};
