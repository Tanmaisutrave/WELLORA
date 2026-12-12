import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Video, MessageSquare, Users, BookOpen, BarChart2, Calendar, ArrowRight, Clock, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { studentService } from '../../services/studentService';
import { workshopService } from '../../services/workshopService';
import { resourceService } from '../../services/resourceService';
import { format, parseISO } from 'date-fns';
import type { Resource } from '../../types';

const fadeUp = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4 } } };
const stagger = { show: { transition: { staggerChildren: 0.07 } } };

export const StudentDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { getUserNotifications, fetchNotifications, unreadCount } = useNotificationStore();
  const notifications = user ? getUserNotifications(user.id).filter(n => !n.isRead).slice(0, 4) : [];

  const { data: dashData, isLoading, error, refetch } = useApi(() => studentService.getDashboard(), [user?.id]);
  const { data: workshopData } = useApi(() => workshopService.list({ workshop_status: 'upcoming', page_size: 3 }), []);
  const { data: resourceData } = useApi(() => resourceService.list({ featured_only: true, page_size: 3 }), []);

  useEffect(() => {
    if (user) fetchNotifications(user.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const stats       = dashData?.stats ?? {};
  const upcoming    = dashData?.upcoming_appointments ?? [];
  const student     = dashData?.student ?? {};
  const workshops   = workshopData?.items ?? [];
  const recommendedResources: Resource[] = resourceData?.items ?? [];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const completionPct = stats.total_activities > 0
    ? Math.round((stats.completed_activities / stats.total_activities) * 100) : 0;

  if (isLoading) return (
    <div>
      <div className="mb-6">
        <div className="h-8 bg-border/40 rounded w-64 mb-2 animate-pulse" />
        <div className="h-4 bg-border/30 rounded w-48 animate-pulse" />
      </div>
      <LoadingSkeleton rows={6} />
    </div>
  );

  if (error) return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-main-text">Dashboard</h1>
      </div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  return (
    <div>
      <motion.div initial="hidden" animate="show" variants={stagger} className="mb-6">
        <motion.div variants={fadeUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-heading font-bold text-main-text">
              {greeting}, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p className="text-sm text-secondary-text mt-1">Here's your wellbeing overview for today</p>
          </div>
          {student.wellbeing_score != null && (
            <div className="card px-4 py-3 flex items-center gap-3">
              <BarChart2 size={20} className="text-primary" />
              <div>
                <p className="text-xs text-secondary-text">Wellbeing Score</p>
                <p className="text-sm font-semibold text-primary">{student.wellbeing_score}/100</p>
              </div>
            </div>
          )}
        </motion.div>

        <motion.div variants={stagger} className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { title: 'Total Activities',  value: stats.total_activities ?? 0,     icon: <BarChart2 size={18} />, color: 'primary' as const },
            { title: 'Completed',         value: stats.completed_activities ?? 0,  icon: <CheckCircle size={18} />, color: 'success' as const },
            { title: 'Upcoming Sessions', value: stats.upcoming_appointments ?? 0, icon: <Users size={18} />,     color: 'teal' as const },
            { title: 'Unread Alerts',     value: unreadCount,                      icon: <BarChart2 size={18} />, color: 'warning' as const },
          ].map(stat => (
            <motion.div key={stat.title} variants={fadeUp}>
              <StatCard {...stat} />
            </motion.div>
          ))}
        </motion.div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions */}
          <div className="card p-5">
            <h3 className="font-heading font-semibold text-main-text mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {[
                { label: 'Get Immediate Help',  icon: Video,        to: '/student/live-counselling', primary: true },
                { label: 'Chat with Counsellor',icon: MessageSquare,to: '/student/chat',             primary: false },
                { label: 'Book Appointment',     icon: Calendar,     to: '/student/face-to-face',    primary: false },
                { label: 'Log Your Mood',        icon: BarChart2,    to: '/student/assessments',     primary: false },
                { label: 'Self-Help Centre',     icon: BookOpen,     to: '/student/self-help',       primary: false },
                { label: 'View Activities',      icon: CheckCircle,  to: '/student/activities',      primary: false },
              ].map(action => (
                <Link key={action.label} to={action.to}
                  className={`flex flex-col items-center gap-2 p-3 rounded-lg border text-xs font-medium text-center transition-all ${
                    action.primary
                      ? 'bg-primary text-white border-primary hover:bg-primary-800'
                      : 'border-border text-secondary-text hover:border-primary/30 hover:bg-mint/50 hover:text-primary'
                  }`}>
                  <action.icon size={18} />{action.label}
                </Link>
              ))}
            </div>
          </div>

          {/* Upcoming appointments */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-main-text">Upcoming Appointments</h3>
              <Link to="/student/appointments" className="text-xs text-primary hover:underline flex items-center gap-1">
                View all <ArrowRight size={12} />
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <div className="text-center py-8">
                <Calendar size={28} className="text-secondary-text mx-auto mb-2" />
                <p className="text-sm text-secondary-text">No upcoming appointments</p>
                <Link to="/student/face-to-face" className="btn-primary btn-sm mt-3">Book Now</Link>
              </div>
            ) : (
              <div className="space-y-3">
                {upcoming.slice(0, 3).map((apt: Record<string, unknown>) => (
                  <div key={apt.id as string} className="flex items-center gap-4 p-3 rounded-lg bg-ivory border border-border">
                    <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
                      {apt.type === 'face-to-face' ? <Users size={18} className="text-primary" />
                        : apt.type === 'chat'       ? <MessageSquare size={18} className="text-primary" />
                        : <Video size={18} className="text-primary" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-main-text truncate">{apt.counsellor_name as string}</p>
                      <p className="text-xs text-secondary-text mt-0.5">
                        {format(parseISO(apt.date as string), 'EEE, MMM d')} · {apt.time as string} · {apt.duration as number} min
                      </p>
                    </div>
                    <StatusBadge status={apt.status as string} size="sm" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity Progress */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-main-text">Activity Progress</h3>
              <Link to="/student/activities" className="text-xs text-primary hover:underline flex items-center gap-1">
                My Activities <ArrowRight size={12} />
              </Link>
            </div>
            <div className="mb-4">
              <ProgressBar value={completionPct} size="lg" color="primary" showLabel
                label={`${stats.completed_activities ?? 0} of ${stats.total_activities ?? 0} activities completed`} />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Notifications */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-main-text">Notifications</h3>
              <Link to="/student/notifications" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-secondary-text text-center py-4">All caught up!</p>
            ) : (
              <div className="space-y-3">
                {notifications.map(n => (
                  <div key={n.id} className="flex items-start gap-2.5">
                    <div className="w-1.5 h-1.5 bg-primary rounded-full flex-shrink-0 mt-1.5" />
                    <div>
                      <p className="text-xs font-semibold text-main-text">{n.title}</p>
                      <p className="text-xs text-secondary-text line-clamp-2 mt-0.5">{n.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming workshops */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-main-text">Upcoming Workshops</h3>
              <Link to="/student/workshops" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            <div className="space-y-3">
              {workshops.map((ws: Record<string, unknown>) => (
                <div key={ws.id as string} className="p-3 rounded-lg bg-ivory border border-border">
                  <p className="text-xs font-semibold text-main-text line-clamp-2">{ws.title as string}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <Clock size={11} className="text-secondary-text" />
                    <p className="text-xs text-secondary-text">
                      {format(parseISO(ws.date as string), 'MMM d')} · {ws.time as string}
                    </p>
                  </div>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-secondary-text">{ws.registered as number}/{ws.capacity as number} registered</span>
                    <span className="text-xs font-medium text-teal capitalize">{ws.mode as string}</span>
                  </div>
                </div>
              ))}
              {workshops.length === 0 && (
                <p className="text-xs text-secondary-text text-center py-4">No upcoming workshops</p>
              )}
            </div>
          </div>

          {/* Resources */}
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-heading font-semibold text-main-text">Recommended Resources</h3>
              <Link to="/resources" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            {recommendedResources.length === 0 ? (
              <p className="text-xs text-secondary-text text-center py-4">No featured resources available</p>
            ) : (
              <div className="space-y-3">
                {recommendedResources.map(r => (
                  <Link key={r.id} to="/resources" className="flex items-center gap-2.5 group">
                    <div className="w-7 h-7 bg-mint rounded-md flex items-center justify-center flex-shrink-0">
                      <BookOpen size={13} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-main-text group-hover:text-primary transition-colors line-clamp-1">{r.title}</p>
                      <p className="text-[10px] text-secondary-text capitalize">{r.type}{r.readTime ? ` · ${r.readTime} min read` : ''}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
