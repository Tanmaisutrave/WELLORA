import type { MonthlyData, ServiceData, CategoryData } from '../types';

export const monthlyEngagementData: MonthlyData[] = [
  { month: 'Jul', sessions: 45, workshops: 2, trainings: 8, selfHelp: 120, assessments: 60 },
  { month: 'Aug', sessions: 78, workshops: 4, trainings: 15, selfHelp: 180, assessments: 95 },
  { month: 'Sep', sessions: 142, workshops: 8, trainings: 42, selfHelp: 310, assessments: 190 },
  { month: 'Oct', sessions: 185, workshops: 12, trainings: 68, selfHelp: 420, assessments: 245 },
  { month: 'Nov', sessions: 198, workshops: 15, trainings: 82, selfHelp: 480, assessments: 285 },
  { month: 'Dec', sessions: 162, workshops: 10, trainings: 65, selfHelp: 390, assessments: 220 },
];

export const serviceUtilisationData: ServiceData[] = [
  { name: 'Face-to-Face Counselling', value: 38, color: '#173D35' },
  { name: 'Chat Counselling', value: 24, color: '#477C70' },
  { name: '24×7 Live Support', value: 15, color: '#5C9B78' },
  { name: 'Workshops', value: 13, color: '#E8A44A' },
  { name: 'Trainings', value: 10, color: '#DCECE3' },
];

export const activityCategoryData: CategoryData[] = [
  { category: 'Counselling', count: 312, completed: 285, pending: 27 },
  { category: 'Workshops', count: 248, completed: 230, pending: 18 },
  { category: 'Trainings', count: 185, completed: 142, pending: 43 },
  { category: 'Self-Help', count: 1240, completed: 1180, pending: 60 },
  { category: 'Assessments', count: 820, completed: 790, pending: 30 },
];

export const activityWeeklyData = [
  { week: 'W1', completed: 12, pending: 4 },
  { week: 'W2', completed: 18, pending: 3 },
  { week: 'W3', completed: 15, pending: 5 },
  { week: 'W4', completed: 22, pending: 2 },
  { week: 'W5', completed: 20, pending: 4 },
];

export const activityMonthlyData = [
  { month: 'Jul', completed: 38, pending: 12 },
  { month: 'Aug', completed: 52, pending: 10 },
  { month: 'Sep', completed: 68, pending: 14 },
  { month: 'Oct', completed: 76, pending: 9 },
  { month: 'Nov', completed: 82, pending: 11 },
  { month: 'Dec', completed: 74, pending: 8 },
];

export const weeklyEngagementTrend = [
  { week: 'W1 Nov', students: 85, activities: 210 },
  { week: 'W2 Nov', students: 92, activities: 248 },
  { week: 'W3 Nov', students: 108, activities: 295 },
  { week: 'W4 Nov', students: 115, activities: 318 },
  { week: 'W1 Dec', students: 102, activities: 275 },
  { week: 'W2 Dec', students: 98, activities: 262 },
];

export const workshopAttendanceData = [
  { workshop: 'Anxiety Workshop', capacity: 50, attended: 48 },
  { workshop: 'Sleep Better', capacity: 30, attended: 28 },
  { workshop: 'Nutritional Wellbeing', capacity: 40, attended: 40 },
  { workshop: 'Academic Stress', capacity: 40, attended: 32 },
  { workshop: 'Mindfulness Intro', capacity: 25, attended: 20 },
  { workshop: 'Resilience', capacity: 60, attended: 45 },
];

export const trainingProgressData = [
  { training: 'Mental Health First Aid', enrolled: 48, inProgress: 32, completed: 10, notStarted: 6 },
  { training: 'Peer Support', enrolled: 22, inProgress: 15, completed: 4, notStarted: 3 },
  { training: 'MBSR Programme', enrolled: 35, inProgress: 25, completed: 8, notStarted: 2 },
  { training: 'Wellness Coaching', enrolled: 18, inProgress: 12, completed: 2, notStarted: 4 },
  { training: 'Leadership & EQ', enrolled: 30, inProgress: 0, completed: 30, notStarted: 0 },
];

export const adminDashboardStats = {
  totalStudents: 1248,
  totalCounsellors: 4,
  totalSessions: 810,
  activeSessions: 15,
  workshopParticipants: 316,
  trainingEnrollments: 153,
  pendingRequests: 12,
  avgWellbeingScore: 68,
};
