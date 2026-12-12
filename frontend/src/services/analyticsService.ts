import apiClient from './apiClient';

export interface AnalyticsFilterParams {
  year?: number;
  date_from?: string;
  date_to?: string;
}

export interface TrendDelta {
  value: number | null;
  label: string;
  current: number;
  previous: number;
}

export interface DashboardTrends {
  students: TrendDelta;
  sessions: TrendDelta;
  workshops: TrendDelta;
  wellbeing: TrendDelta;
}

export interface AdminDashboardStats {
  total_students: number;
  active_students: number;
  total_counsellors: number;
  total_sessions: number;
  active_sessions: number;
  total_counselling_requests: number;
  cancelled_appointments: number;
  activity_participation: number;
  total_activities: number;
  completed_activities: number;
  total_workshops: number;
  workshop_participants: number;
  workshop_registrations: number;
  workshop_attendance_count: number;
  workshop_participation_rate: number;
  total_trainings: number;
  training_enrollments: number;
  completed_trainings: number;
  avg_training_progress: number;
  pending_requests: number;
  avg_wellbeing_score: number;
  mood_entries_count: number;
  avg_mood_score: number | null;
  assessment_submissions_count: number;
  trends: DashboardTrends;
}

export interface MonthlyEngagementPoint {
  month: string;
  sessions: number;
  workshops: number;
  trainings: number;
  selfHelp: number;
  assessments: number;
}

export interface ServiceUtilisationPoint {
  name: string;
  value: number;
  color: string;
  count: number;
}

export interface CategoryActivityPoint {
  category: string;
  count: number;
  completed: number;
  pending: number;
}

export interface WeeklyEngagementPoint {
  week: string;
  students: number;
  activities: number;
}

export interface WorkshopAttendancePoint {
  workshop: string;
  capacity: number;
  registered: number;
  attended: number;
  participation_rate: number;
}

export interface TrainingProgressPoint {
  training: string;
  enrolled: number;
  inProgress: number;
  completed: number;
  notStarted: number;
  avgProgress: number;
}

export interface WellbeingDomainPoint {
  metric: string;
  value: number;
  sample_count: number;
}

export interface CounsellingMonthlyPoint {
  month: string;
  completed: number;
  confirmed: number;
  cancelled: number;
}

export interface CounsellingMetrics {
  total_requests: number;
  pending_appointments: number;
  confirmed_appointments: number;
  completed_sessions: number;
  cancelled_appointments: number;
  monthly_trend: CounsellingMonthlyPoint[];
}

export interface MoodAggregatePoint {
  date: string;
  avg_mood: number;
  entries: number;
}

export interface AnalyticsResponse {
  date_from: string | null;
  date_to: string | null;
  dashboard_stats: AdminDashboardStats;
  monthly_engagement: MonthlyEngagementPoint[];
  service_utilisation: ServiceUtilisationPoint[];
  activity_by_category: CategoryActivityPoint[];
  weekly_engagement_trend: WeeklyEngagementPoint[];
  workshop_attendance: WorkshopAttendancePoint[];
  training_progress: TrainingProgressPoint[];
  wellbeing_domains: WellbeingDomainPoint[];
  counselling_metrics: CounsellingMetrics;
  mood_trend: MoodAggregatePoint[];
}

function normalizeParams(
  yearOrFilters?: number | AnalyticsFilterParams,
): Record<string, string | number> | undefined {
  if (yearOrFilters === undefined) return undefined;
  const raw: AnalyticsFilterParams =
    typeof yearOrFilters === 'number' ? { year: yearOrFilters } : yearOrFilters;
  const params: Record<string, string | number> = {};
  if (raw.year) params.year = raw.year;
  if (raw.date_from) params.date_from = raw.date_from;
  if (raw.date_to) params.date_to = raw.date_to;
  return Object.keys(params).length > 0 ? params : undefined;
}

export const analyticsService = {
  async getFullAnalytics(yearOrFilters?: number | AnalyticsFilterParams): Promise<AnalyticsResponse> {
    const res = await apiClient.get<AnalyticsResponse>('/analytics/', {
      params: normalizeParams(yearOrFilters),
    });
    return res.data;
  },
  async getDashboardStats(filters?: AnalyticsFilterParams): Promise<AdminDashboardStats> {
    const res = await apiClient.get<AdminDashboardStats>('/analytics/dashboard-stats', {
      params: normalizeParams(filters),
    });
    return res.data;
  },
  async getMonthlyEngagement(yearOrFilters?: number | AnalyticsFilterParams): Promise<MonthlyEngagementPoint[]> {
    const res = await apiClient.get<MonthlyEngagementPoint[]>('/analytics/monthly-engagement', {
      params: normalizeParams(yearOrFilters),
    });
    return res.data;
  },
  async getServiceUtilisation(filters?: AnalyticsFilterParams): Promise<ServiceUtilisationPoint[]> {
    const res = await apiClient.get<ServiceUtilisationPoint[]>('/analytics/service-utilisation', {
      params: normalizeParams(filters),
    });
    return res.data;
  },
  async getWorkshopAttendance(filters?: AnalyticsFilterParams): Promise<WorkshopAttendancePoint[]> {
    const res = await apiClient.get<WorkshopAttendancePoint[]>('/analytics/workshop-attendance', {
      params: normalizeParams(filters),
    });
    return res.data;
  },
  async getTrainingProgress(filters?: AnalyticsFilterParams): Promise<TrainingProgressPoint[]> {
    const res = await apiClient.get<TrainingProgressPoint[]>('/analytics/training-progress', {
      params: normalizeParams(filters),
    });
    return res.data;
  },
  async getWellbeingDomains(filters?: AnalyticsFilterParams): Promise<WellbeingDomainPoint[]> {
    const res = await apiClient.get<WellbeingDomainPoint[]>('/analytics/wellbeing-domains', {
      params: normalizeParams(filters),
    });
    return res.data;
  },
};
