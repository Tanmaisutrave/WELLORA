import apiClient from './apiClient';
import type { Assessment, AssessmentResult } from '../types';

function mapAssessment(raw: Record<string, unknown>): Assessment {
  return {
    id: String(raw.id),
    title: raw.title as string,
    description: (raw.description as string) ?? '',
    type: raw.type as Assessment['type'],
    estimatedMinutes: raw.estimated_minutes as number,
    questions: ((raw.questions as Record<string, unknown>[]) ?? []).map((q) => ({
      id: String(q.id),
      text: q.text as string,
      options: (q.options as { value: number; label: string }[]) ?? [],
    })),
  };
}

function mapResult(raw: Record<string, unknown>): AssessmentResult {
  return {
    id: String(raw.id),
    assessmentId: String(raw.assessment_id),
    studentId: String(raw.student_id),
    score: raw.score as number,
    maxScore: raw.max_score as number,
    interpretation: (raw.interpretation as string) ?? '',
    completedAt: raw.completed_at as string,
    answers: ((raw.answers as Record<string, unknown>[]) ?? []).map((ans) => ({
      questionId: String(ans.question_id ?? ans.questionId ?? ''),
      value: Number(ans.value ?? 0),
    })),
  };
}

export const assessmentService = {
  async list(): Promise<Assessment[]> {
    const res = await apiClient.get('/assessments/');
    return (res.data as Record<string, unknown>[]).map(mapAssessment);
  },

  async get(id: number | string): Promise<Assessment> {
    const res = await apiClient.get(`/assessments/${id}`);
    return mapAssessment(res.data);
  },

  async submit(
    assessmentId: number | string,
    answers: { question_id: number; value: number }[]
  ): Promise<AssessmentResult> {
    const res = await apiClient.post(`/assessments/${assessmentId}/submit`, { answers });
    return mapResult(res.data);
  },

  async myResults(): Promise<AssessmentResult[]> {
    const res = await apiClient.get('/assessments/results/my');
    return (res.data as Record<string, unknown>[]).map(mapResult);
  },
};
