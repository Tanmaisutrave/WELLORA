// ============================================================
// WELLORA – Core TypeScript Types
// ============================================================

export type UserRole = 'student' | 'counsellor' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatar?: string;
  studentId?: string;
  department?: string;
  year?: string;
  phone?: string;
  createdAt: string;
  isActive: boolean;
}

export interface Student extends User {
  role: 'student';
  studentId: string;
  department: string;
  year: string;
  wellbeingScore?: number;
}

export interface Counsellor extends User {
  role: 'counsellor';
  userId?: string;
  title: string;
  qualifications: string[];
  specialisations: string[];
  experience: number;
  bio: string;
  availabilityStatus: 'available' | 'busy' | 'offline';
  rating: number;
  totalSessions: number;
  languages: string[];
  location: string;
}

export type AppointmentType = 'face-to-face' | 'chat' | 'live';
export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';

export interface Appointment {
  id: string;
  studentId: string;
  counsellorId: string;
  counsellorName: string;
  studentName: string;
  type: AppointmentType;
  status: AppointmentStatus;
  date: string;
  time: string;
  duration: number; // minutes
  location?: string;
  notes?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  content: string;
  timestamp: string;
  isRead: boolean;
}

export interface ChatConversation {
  id: string;
  studentId: string;
  counsellorId: string;
  studentName: string;
  counsellorName: string;
  status: 'active' | 'closed' | 'pending';
  lastMessage?: string;
  lastMessageTime?: string;
  unreadCount: number;
  messages: ChatMessage[];
  createdAt: string;
}

export type WorkshopStatus = 'upcoming' | 'ongoing' | 'completed' | 'cancelled';
export type RegistrationStatus = 'registered' | 'waitlisted' | 'attended' | 'missed' | 'not-registered';

export interface Workshop {
  id: string;
  title: string;
  description: string;
  facilitator: string;
  category: WorkshopCategory;
  date: string;
  time: string;
  duration: number; // minutes
  location: string;
  mode: 'in-person' | 'online' | 'hybrid';
  capacity: number;
  registered: number;
  status: WorkshopStatus;
  tags: string[];
  imageUrl?: string;
}

export type WorkshopCategory =
  | 'stress-management'
  | 'mindfulness'
  | 'resilience'
  | 'anxiety'
  | 'relationships'
  | 'career-wellness'
  | 'sleep'
  | 'nutrition'
  | 'fitness';

export interface Training {
  id: string;
  title: string;
  description: string;
  category: TrainingCategory;
  instructor: string;
  duration: number; // hours
  modules: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  enrolledCount: number;
  capacity: number;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'upcoming';
  tags: string[];
  imageUrl?: string;
}

export type TrainingCategory =
  | 'mental-health-literacy'
  | 'peer-support'
  | 'crisis-response'
  | 'mindfulness-facilitator'
  | 'wellness-coaching'
  | 'leadership';

export interface StudentTrainingProgress {
  trainingId: string;
  studentId: string;
  enrolledDate: string;
  completedModules: number;
  totalModules: number;
  status: 'enrolled' | 'in-progress' | 'completed';
  completedDate?: string;
  certificateId?: string;
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5;
export type MoodLabel = 'Very Low' | 'Low' | 'Okay' | 'Good' | 'Excellent';

export interface MoodEntry {
  id: string;
  studentId: string;
  date: string;
  mood: MoodLevel;
  label: MoodLabel;
  notes?: string;
  factors?: string[];
}

export interface Assessment {
  id: string;
  title: string;
  description: string;
  type: 'phq9' | 'gad7' | 'wellbeing' | 'stress' | 'custom';
  questions: AssessmentQuestion[];
  estimatedMinutes: number;
}

export interface AssessmentQuestion {
  id: string;
  text: string;
  options: { value: number; label: string }[];
}

export interface AssessmentResult {
  id: string;
  assessmentId: string;
  studentId: string;
  score: number;
  maxScore: number;
  interpretation: string;
  completedAt: string;
  answers: { questionId: string; value: number }[];
}

export type ResourceCategory =
  | 'anxiety'
  | 'depression'
  | 'stress'
  | 'relationships'
  | 'sleep'
  | 'mindfulness'
  | 'self-care'
  | 'crisis'
  | 'academic';

export type ResourceType = 'article' | 'video' | 'guide' | 'worksheet' | 'podcast';

export interface Resource {
  id: string;
  title: string;
  description: string;
  category: ResourceCategory;
  type: ResourceType;
  author?: string;
  readTime?: number;
  url?: string;
  tags: string[];
  publishedAt: string;
  isFeatured?: boolean;
}

export interface SelfHelpActivity {
  id: string;
  title: string;
  description: string;
  category: SelfHelpCategory;
  duration: number; // minutes
  difficulty: 'easy' | 'medium' | 'challenging';
  instructions: string[];
  benefits: string[];
  tags: string[];
}

export type SelfHelpCategory =
  | 'meditation'
  | 'breathing'
  | 'journaling'
  | 'exercise'
  | 'sleep'
  | 'nutrition'
  | 'social';

export type ActivityType =
  | 'appointment'
  | 'workshop'
  | 'training'
  | 'self-help'
  | 'assessment'
  | 'chat-session';

export type ActivityStatus = 'completed' | 'pending' | 'in-progress' | 'cancelled' | 'missed';

export interface Activity {
  id: string;
  studentId: string;
  type: ActivityType;
  title: string;
  description: string;
  status: ActivityStatus;
  date: string;
  duration?: number;
  category?: string;
  relatedId?: string; // ID of appointment, workshop, etc.
  points?: number;
  isSelfReported?: boolean;
  createdAt: string;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  earnedAt?: string;
  isEarned: boolean;
}

export type NotificationCategory =
  | 'appointment'
  | 'workshop'
  | 'training'
  | 'system'
  | 'reminder'
  | 'activity';

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
  relatedId?: string;
}

export interface CampusLocation {
  id: string;
  name: string;
  building: string;
  floor: string;
  room: string;
  phone: string;
  email: string;
  hours: string;
  counsellors: string[];
}

export interface AdminStats {
  totalStudents: number;
  totalCounsellors: number;
  totalSessions: number;
  activeSessions: number;
  workshopParticipants: number;
  trainingEnrollments: number;
  pendingRequests: number;
  avgWellbeingScore: number;
  monthlyEngagement: MonthlyData[];
  serviceUtilisation: ServiceData[];
  activityByCategory: CategoryData[];
}

export interface MonthlyData {
  month: string;
  sessions: number;
  workshops: number;
  trainings: number;
  selfHelp: number;
  assessments: number;
}

export interface ServiceData {
  name: string;
  value: number;
  color: string;
}

export interface CategoryData {
  category: string;
  count: number;
  completed: number;
  pending: number;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export interface LoginCredentials {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  studentId: string;
  department: string;
  year: string;
  phone?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
}

export interface PaginationState {
  page: number;
  pageSize: number;
  total: number;
}

export interface FilterState {
  search: string;
  category?: string;
  status?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export type ContactEnquiryStatus = 'new' | 'in_progress' | 'resolved';

export interface ContactEnquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: ContactEnquiryStatus;
  adminResponse?: string;
  respondedById?: string;
  respondedAt?: string;
  createdAt: string;
  updatedAt: string;
}
