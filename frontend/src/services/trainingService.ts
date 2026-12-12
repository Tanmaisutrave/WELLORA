import apiClient from './apiClient';
import type { Training, StudentTrainingProgress } from '../types';

function mapTraining(raw: Record<string, unknown>): Training {
  return {
    id: String(raw.id),
    title: raw.title as string,
    description: (raw.description as string) ?? '',
    category: raw.category as Training['category'],
    instructor: raw.instructor as string,
    duration: raw.duration as number,
    modules: raw.modules as number,
    level: raw.level as Training['level'],
    enrolledCount: raw.enrolled_count as number,
    capacity: raw.capacity as number,
    startDate: raw.start_date as string,
    endDate: raw.end_date as string,
    status: raw.status as Training['status'],
    tags: (raw.tags as string[]) ?? [],
    imageUrl: raw.image_url as string | undefined,
  };
}

function mapProgress(raw: Record<string, unknown>): StudentTrainingProgress {
  return {
    trainingId: String(raw.training_id),
    studentId: String(raw.student_id),
    enrolledDate: raw.enrolled_date as string,
    completedModules: raw.completed_modules as number,
    totalModules: raw.total_modules as number,
    status: raw.status as StudentTrainingProgress['status'],
    completedDate: raw.completed_date as string | undefined,
    certificateId: raw.certificate_id as string | undefined,
  };
}

export const trainingService = {
  async list(params?: Record<string, string | number>) {
    const res = await apiClient.get('/trainings/', { params });
    return {
      ...res.data,
      items: (res.data.items as Record<string, unknown>[]).map(mapTraining),
    };
  },
  async getMyProgress(): Promise<StudentTrainingProgress[]> {
    const res = await apiClient.get('/trainings/my-progress');
    return (res.data as Record<string, unknown>[]).map(mapProgress);
  },
  async enrol(id: number | string): Promise<{ message: string }> {
    const res = await apiClient.post(`/trainings/${id}/enrol`);
    return res.data;
  },
  async updateProgress(
    id: number | string,
    completedModules: number
  ): Promise<StudentTrainingProgress> {
    const res = await apiClient.patch(`/trainings/${id}/progress`, {
      completed_modules: completedModules,
    });
    return mapProgress(res.data);
  },
  async create(payload: Record<string, unknown>) {
    const res = await apiClient.post('/trainings/', payload);
    return mapTraining(res.data);
  },
  async update(id: number | string, payload: Record<string, unknown>) {
    const res = await apiClient.patch(`/trainings/${id}`, payload);
    return mapTraining(res.data);
  },
  async archive(id: number | string): Promise<{ message: string }> {
    const res = await apiClient.delete(`/trainings/${id}`);
    return res.data;
  },
};
