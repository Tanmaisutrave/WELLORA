import apiClient from './apiClient';
import type { Resource, SelfHelpActivity } from '../types';

function mapResource(raw: Record<string, unknown>): Resource {
  return {
    id: String(raw.id),
    title: raw.title as string,
    description: (raw.description as string) ?? '',
    category: raw.category as Resource['category'],
    type: raw.type as Resource['type'],
    author: raw.author as string | undefined,
    readTime: raw.read_time as number | undefined,
    url: raw.url as string | undefined,
    tags: (raw.tags as string[]) ?? [],
    publishedAt: raw.published_at as string,
    isFeatured: (raw.is_featured as boolean) ?? false,
  };
}

function mapSelfHelp(raw: Record<string, unknown>): SelfHelpActivity {
  return {
    id: String(raw.id),
    title: raw.title as string,
    description: (raw.description as string) ?? '',
    category: raw.category as SelfHelpActivity['category'],
    duration: raw.duration as number,
    difficulty: raw.difficulty as SelfHelpActivity['difficulty'],
    instructions: (raw.instructions as string[]) ?? [],
    benefits: (raw.benefits as string[]) ?? [],
    tags: (raw.tags as string[]) ?? [],
  };
}

export const resourceService = {
  async list(params?: Record<string, string | number | boolean>) {
    const res = await apiClient.get('/resources/', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapResource),
    };
  },

  async getSelfHelp(params?: { category?: string; difficulty?: string }): Promise<SelfHelpActivity[]> {
    const res = await apiClient.get('/resources/self-help', { params });
    return (res.data as Record<string, unknown>[]).map(mapSelfHelp);
  },
};
