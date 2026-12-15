import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users, Calendar, CheckCircle2, Clock, MessageSquare,
  ArrowRight, Star, Video, Sparkles, SlidersHorizontal
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { StatCard } from '../../components/common/StatCard';
import { ChartCard } from '../../components/common/ChartCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService, type CounsellorWeeklyAvailability } from '../../services/counsellorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiErrorMessage } from '../../services/apiClient';

const MODALITY_COLORS: Record<string, string> = {
  'face-to-face': '#3A0F34',
  chat: '#EAAA00',
  live: '#6F4E37',
};

const fadeUp = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export const CounsellorDashboard: React.FC = () => {
  const { user } = useAuthStore();

  const { data: dash, isLoading, error, refetch } = useApi(
    () => counsellorService.getDashboard(),
    [user?.id]
  );

  const { data: pendingData, refetch: refetchPending } = useApi(
    () => counsellorService.getSessions({ apt_status: 'pending', page_size: 20 }),
    [user?.id]
  );

  const { data: allSessionsData } = useApi(
    () => counsellorService.getSessions({ page_size: 100 }),
    [user?.id]
  );

  const { data: weeklyAvail } = useApi<CounsellorWeeklyAvailability>(
    () => counsellorService.getAvailability(),
    [user?.id]
  );

  const handleAccept = async (id: string) => {
    try {
      await appointmentService.updateStatus(id, 'confirmed');
      toast.success('Request accepted', 'The appointment has been confirmed.');
      refetch();
      refetchPending();
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      toast.error('Failed to accept', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  const handleDecline = async (id: string) => {
    try {
      await appointmentService.updateStatus(id, 'cancelled');
      toast.info('Request declined', 'The appointment has been cancelled.');
      refetch();
      refetchPending();
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      toast.error('Failed to decline', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="mb-6">
          <div className="h-9 bg-lavender rounded-xl w-72 mb-2 animate-pulse" />
          <div className="h-4 bg-ice-silver/70 rounded-lg w-52 animate-pulse" />
        </div>
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Counsellor Dashboard</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const counsellor = (dash?.counsellor ?? {}) as Record<string, unknown>;
  const stats = dash?.stats ?? {};
  const schedule = (dash?.today_schedule ?? []) as Record<string, unknown>[];
  const pendingList = (pendingData?.items ??
    schedule.filter((a: Record<string, unknown>) => a.status === 'pending')) as Record<string, unknown>[];
  const allSessions = (allSessionsData?.items ?? []) as Record<string, unknown>[];

  const uniqueStudents = new Set(allSessions.map(s => s.student_id)).size;

  const modalityCounts = allSessions.reduce<Record<string, number>>((acc, s) => {
    const t = String(s.type ?? 'face-to-face');
    acc[t] = (acc[t] ?? 0) + 1;
    return acc;
  }, {});

  const sessionBreakdown = Object.entries(modalityCounts).map(([key, count]) => ({
    name: key === 'face-to-face' ? 'Face-to-Face' : key === 'chat' ? 'Chat' : 'Live Video',
    value: count,
    color: MODALITY_COLORS[key] ?? '#3A0F34',
  }));

  const activeDaysCount = weeklyAvail
    ? weeklyAvail.days.filter(d => d.is_active && d.periods.some(p => p.is_enabled)).length
    : 0;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const nameParts = (user?.name ?? '').trim().split(/\s+/).filter(Boolean);
  const displayGreetingName =
    nameParts[0] && /^(dr|prof)\.?$/i.test(nameParts[0]) && nameParts[1]
      ? `${nameParts[0]} ${nameParts[1]}`
      : nameParts[0] || 'Counsellor';
  const ratingValue = typeof counsellor.rating === 'number' ? counsellor.rating : null;

  return (
    <motion.div initial="hidden" animate="show" variants={fadeUp} className="space-y-7">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lavender text-aubergine text-[11px] font-ui font-semibold">
              <Sparkles size={12} className="text-marigold-600" />
              {(counsellor.title as string) || 'Campus Counsellor'}
            </span>
            {Boolean(counsellor.availability_status) && (
              <StatusBadge status={String(counsellor.availability_status)} size="sm" />
            )}
          </div>
          <h1 className="text-3xl sm:text-4xl font-heading font-bold text-aubergine">
            {greeting},{' '}
            <span className="font-editorial italic font-semibold text-aubergine-600">
              {displayGreetingName}
            </span>
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Here is your counselling schedule and student care overview for today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link to="/counsellor/calendar" className="btn-secondary btn-sm rounded-full">
            <SlidersHorizontal size={14} /> Manage Availability
          </Link>
          <Link to="/counsellor/chat" className="btn-marigold btn-sm rounded-full">
            <MessageSquare size={14} /> Open Chat ({stats.active_chats ?? 0})
          </Link>
        </div>
      </div>

      {/* KPI Row (4 Balanced Cards — 1 col on mobile so labels never truncate) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Today's Sessions"
          value={stats.today_appointments ?? 0}
          subtitle="Confirmed & pending today"
          icon={<Calendar size={20} />}
          color="primary"
        />
        <StatCard
          title="Students Supported"
          value={uniqueStudents}
          subtitle={`${stats.pending_requests ?? 0} pending requests`}
          icon={<Users size={20} />}
          color="teal"
        />
        <StatCard
          title="Completed Sessions"
          value={stats.completed_sessions ?? 0}
          subtitle={`${stats.active_chats ?? 0} active chat threads`}
          icon={<CheckCircle2 size={20} />}
          color="success"
        />
        <StatCard
          title="Avg. Rating"
          value={ratingValue !== null ? `${ratingValue.toFixed(1)} ★` : '—'}
          subtitle={`${counsellor.total_sessions ?? stats.completed_sessions ?? 0} lifetime sessions`}
          icon={<Star size={20} />}
          color="warning"
        />
      </div>

      {/* Row 2: Today's Schedule + Session Insights */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="card p-6 lg:col-span-7 bg-white">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-base font-ui font-bold text-aubergine">Today&apos;s Sessions</h2>
              <p className="text-xs text-secondary-text mt-0.5">Scheduled appointments for today</p>
            </div>
            <Link to="/counsellor/sessions" className="text-xs font-ui font-semibold text-aubergine hover:underline flex items-center gap-1">
              All sessions <ArrowRight size={13} />
            </Link>
          </div>

          {schedule.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-2xl bg-lavender-light/50 border border-lavender">
              <Calendar size={28} className="text-aubergine/40 mx-auto mb-2" />
              <p className="text-sm font-ui font-semibold text-aubergine">No appointments scheduled today</p>
              <p className="text-xs text-secondary-text mt-1">
                Review your weekly calendar or pending requests below.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {schedule.map(apt => {
                const name = String(apt.student_name ?? 'Student');
                const initials = name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                return (
                  <div
                    key={apt.id as string}
                    className="flex flex-col sm:flex-row sm:items-center gap-3.5 p-4 rounded-2xl bg-lavender-light/40 border border-lavender"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <div className="w-10 h-10 bg-aubergine rounded-xl flex items-center justify-center text-marigold text-xs font-ui font-bold flex-shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-ui font-bold text-aubergine truncate">{name}</p>
                        <p className="text-xs text-secondary-text mt-0.5">
                          <span className="font-semibold text-mocha">{apt.time as string}</span> ·{' '}
                          <span className="capitalize">{String(apt.type).replace('-', ' ')}</span> ·{' '}
                          {apt.duration as number} min
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 self-end sm:self-center">
                      <StatusBadge status={apt.status as string} size="sm" />
                      <Link to="/counsellor/sessions" className="btn-primary btn-sm rounded-xl">
                        View
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Session Insights (Real Modality Breakdown) */}
        <ChartCard
          title="Session Insights"
          subtitle="Distribution across counselling modalities"
          className="lg:col-span-5"
        >
          {sessionBreakdown.length === 0 ? (
            <div className="h-[220px] flex items-center justify-center text-xs text-secondary-text text-center px-4">
              Session breakdown will appear once appointments are recorded.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 items-center">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={sessionBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {sessionBreakdown.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} sessions`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-3">
                {sessionBreakdown.map(item => (
                  <div key={item.name} className="flex items-center justify-between text-xs font-ui">
                    <span className="flex items-center gap-2 text-main-text">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {item.name}
                    </span>
                    <span className="font-bold text-aubergine">{item.value}</span>
                  </div>
                ))}
                <div className="pt-3 border-t border-ice-silver/70 text-[11px] text-secondary-text">
                  Total recorded: <strong className="text-aubergine">{allSessions.length}</strong>
                </div>
              </div>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Row 3: Pending Requests + Availability & Editorial Card */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Pending Requests */}
        <div className="card p-6 lg:col-span-6 bg-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-ui font-bold text-aubergine">Pending Requests</h2>
              <p className="text-xs text-secondary-text mt-0.5">Student booking requests awaiting confirmation</p>
            </div>
            <Link to="/counsellor/sessions" className="text-xs font-ui font-semibold text-aubergine hover:underline">
              Manage all
            </Link>
          </div>
          {pendingList.length === 0 ? (
            <div className="text-center py-8 rounded-2xl bg-ivory border border-ice-silver/70">
              <Clock size={24} className="text-aubergine/40 mx-auto mb-2" />
              <p className="text-sm font-ui font-semibold text-aubergine">All caught up</p>
              <p className="text-xs text-secondary-text mt-0.5">No pending appointment requests right now.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingList.slice(0, 4).map(apt => (
                <div key={apt.id as string} className="p-4 rounded-2xl bg-marigold-50/70 border border-marigold-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <p className="text-sm font-ui font-bold text-aubergine">{apt.student_name as string}</p>
                    <StatusBadge status="pending" size="sm" />
                  </div>
                  <p className="text-xs text-secondary-text">
                    {format(parseISO(apt.date as string), 'MMM d, yyyy')} · {apt.time as string} ·{' '}
                    <span className="capitalize">{String(apt.type).replace('-', ' ')}</span>
                  </p>
                  <div className="flex gap-2.5 mt-3">
                    <button className="btn-primary btn-sm flex-1 rounded-xl" onClick={() => handleAccept(apt.id as string)}>
                      Accept
                    </button>
                    <button
                      className="btn-sm flex-1 rounded-xl border border-error/40 text-error hover:bg-error hover:text-white transition-colors"
                      onClick={() => handleDecline(apt.id as string)}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Availability Summary & Quick Links + Editorial Quote */}
        <div className="lg:col-span-6 space-y-6">
          <div className="card p-6 bg-white">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-ui font-bold text-aubergine">Availability &amp; Workspace</h2>
                <p className="text-xs text-secondary-text mt-0.5">
                  {weeklyAvail
                    ? `${activeDaysCount} active weekdays · ${weeklyAvail.timezone}`
                    : 'Configure your weekly schedule and leave dates'}
                </p>
              </div>
              <Link to="/counsellor/calendar" className="text-xs font-ui font-semibold text-aubergine hover:underline">
                Edit schedule
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                { label: 'Session Queue', icon: Calendar, to: '/counsellor/sessions' },
                { label: 'Chat Workspace', icon: MessageSquare, to: '/counsellor/chat' },
                { label: 'Weekly Calendar', icon: Video, to: '/counsellor/calendar' },
                { label: 'My Profile', icon: Users, to: '/counsellor/profile' },
              ].map(a => (
                <Link key={a.label} to={a.to} className="block">
                  <TiltCard className="p-3.5 rounded-xl border border-ice-silver bg-lavender-light/40 hover:border-aubergine/30 hover:bg-lavender transition-all flex items-center gap-3 text-xs font-ui font-semibold text-aubergine">
                    <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-aubergine shadow-sm flex-shrink-0">
                      <a.icon size={15} />
                    </div>
                    <span>{a.label}</span>
                  </TiltCard>
                </Link>
              ))}
            </div>
          </div>

          <TiltCard tone="dark" maxTilt={4} className="rounded-2xl bg-aubergine-radial text-white p-6 shadow-3d">
            <p className="text-xs font-ui font-semibold uppercase tracking-widest text-marigold mb-2">
              Counsellor Impact
            </p>
            <p className="text-lg font-editorial italic font-medium text-white leading-relaxed">
              &ldquo;Your steady guidance creates a safer, healthier campus community.&rdquo;
            </p>
          </TiltCard>
        </div>
      </div>
    </motion.div>
  );
};
