import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Video, MessageSquare, Users, BookOpen, BarChart2, Calendar,
  ArrowRight, Clock, CheckCircle2, Circle, Bell, Sparkles, GraduationCap,
  Activity as ActivityIcon, SmilePlus
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { WellnessScoreRing } from '../../components/common/WellnessScoreRing';
import { ChartCard } from '../../components/common/ChartCard';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { studentService } from '../../services/studentService';
import { workshopService } from '../../services/workshopService';
import { resourceService } from '../../services/resourceService';
import { moodService } from '../../services/moodService';
import { activityService } from '../../services/activityService';
import type { Activity, Resource } from '../../types';

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

const stagger = {
  show: { transition: { staggerChildren: 0.06 } },
};

export const StudentDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { getUserNotifications, fetchNotifications, unreadCount } = useNotificationStore();
  const [moodDays, setMoodDays] = useState<7 | 14>(7);

  const notifications = user ? getUserNotifications(user.id).filter(n => !n.isRead).slice(0, 4) : [];

  const { data: dashData, isLoading, error, refetch } = useApi(
    () => studentService.getDashboard(),
    [user?.id]
  );
  const { data: moodTrend = [] } = useApi(
    () => moodService.trend(moodDays),
    [user?.id, moodDays]
  );
  const { data: recentMoods = [] } = useApi(
    () => moodService.list(7),
    [user?.id]
  );
  const { data: recentActivitiesData } = useApi(
    () => activityService.getMyActivities({ page_size: 4 }),
    [user?.id]
  );
  const { data: workshopData } = useApi(
    () => workshopService.list({ workshop_status: 'upcoming', page_size: 3 }),
    []
  );
  const { data: resourceData } = useApi(
    () => resourceService.list({ featured_only: true, page_size: 4 }),
    []
  );

  useEffect(() => {
    if (user) fetchNotifications(user.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const stats = dashData?.stats ?? {};
  const upcoming = (dashData?.upcoming_appointments ?? []) as Record<string, unknown>[];
  const student = dashData?.student ?? {};
  const workshops = (workshopData?.items ?? []) as Record<string, unknown>[];
  const recommendedResources: Resource[] = resourceData?.items ?? [];
  const recentActivities: Activity[] = recentActivitiesData?.items ?? [];

  const todayIso = new Date().toISOString().split('T')[0];
  const loggedMoodToday = recentMoods.some(m => m.date === todayIso);
  const hasCompletedActivityToday = recentActivities.some(
    a => a.status === 'completed' && a.date === todayIso
  );

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const completionPct =
    stats.total_activities > 0
      ? Math.round((stats.completed_activities / stats.total_activities) * 100)
      : 0;

  const wellbeingScore = typeof student.wellbeing_score === 'number' ? student.wellbeing_score : null;
  const nextAppointment = upcoming[0];

  const chartData = moodTrend.map(pt => ({
    ...pt,
    shortDate: pt.date ? format(parseISO(pt.date), 'EEE') : '',
  }));

  if (isLoading) {
    return (
      <div>
        <div className="mb-7">
          <div className="h-9 bg-lavender rounded-xl w-72 mb-2 animate-pulse" />
          <div className="h-4 bg-ice-silver/70 rounded-lg w-56 animate-pulse" />
        </div>
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h1 className="page-title">Student Dashboard</h1>
        </div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const dailyFocusItems = [
    {
      label: 'Log today’s mood check-in',
      done: loggedMoodToday,
      to: '/student/assessments',
    },
    {
      label: 'Complete a self-help or reflection activity',
      done: hasCompletedActivityToday,
      to: '/student/self-help',
    },
    {
      label: nextAppointment
        ? `Prepare for session at ${nextAppointment.time as string}`
        : 'Explore upcoming campus workshops',
      done: false,
      to: nextAppointment ? '/student/appointments' : '/student/workshops',
    },
  ];

  return (
    <motion.div initial="hidden" animate="show" variants={stagger} className="space-y-7">
      {/* Personalized Welcome Header */}
      <motion.div
        variants={fadeUp}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lavender text-aubergine text-[11px] font-ui font-semibold mb-2.5">
            <Sparkles size={12} className="text-marigold-600" />
            {student.department ? `${student.department} · ${student.year ?? 'Student'}` : 'Your Personal Wellness Space'}
          </span>
          <h1 className="text-3xl sm:text-4xl font-heading font-bold text-aubergine">
            {greeting},{' '}
            <span className="font-editorial italic font-semibold text-aubergine-600">
              {user?.name?.split(' ')[0]}
            </span>
          </h1>
          <p className="text-sm text-secondary-text mt-1">
            Take a quiet moment for your wellbeing today.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/student/assessments" className="btn-secondary btn-sm rounded-full">
            <SmilePlus size={15} /> Log Mood
          </Link>
          <Link to="/student/live-counselling" className="btn-marigold btn-sm rounded-full">
            <Video size={15} /> 24×7 Support
          </Link>
        </div>
      </motion.div>

      {/* Row 1: Wellness Score + Today's Focus + Date / Progress Snapshot */}
      <motion.div variants={fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Wellness Score Card */}
        <TiltCard
          wrapperClassName="lg:col-span-4 h-full"
          className="card p-6 h-full bg-white flex flex-col justify-between"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-ui font-bold text-aubergine">Your Wellness Score</h2>
              <p className="text-xs text-secondary-text mt-0.5">Based on recent mood &amp; activity</p>
            </div>
            <Link to="/student/assessments" className="text-xs font-ui font-semibold text-aubergine hover:underline">
              Update
            </Link>
          </div>
          <div className="flex items-center gap-5 my-2">
            <WellnessScoreRing
              score={wellbeingScore ?? 0}
              size={118}
              strokeWidth={10}
              label={wellbeingScore !== null ? `${wellbeingScore}` : '—'}
              sublabel={wellbeingScore !== null ? 'of 100' : 'Not rated'}
            />
            <div className="space-y-2.5 flex-1">
              <div className="p-3 rounded-xl bg-lavender-light/70 border border-lavender">
                <p className="text-[11px] font-ui text-secondary-text">Activities Done</p>
                <p className="text-base font-ui font-bold text-aubergine">
                  {stats.completed_activities ?? 0} / {stats.total_activities ?? 0}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-marigold-50 border border-marigold-200">
                <p className="text-[11px] font-ui text-secondary-text">Unread Alerts</p>
                <p className="text-base font-ui font-bold text-aubergine">{unreadCount}</p>
              </div>
            </div>
          </div>
        </TiltCard>

        {/* Daily Focus Checklist */}
        <div className="card p-6 lg:col-span-5 bg-white flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-ui font-bold text-aubergine">Today&apos;s Focus</h2>
              <p className="text-xs text-secondary-text mt-0.5">Gentle daily actions for balance</p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-lavender-light text-aubergine text-[11px] font-ui font-semibold">
              {dailyFocusItems.filter(i => i.done).length}/{dailyFocusItems.length} Done
            </span>
          </div>
          <div className="space-y-3">
            {dailyFocusItems.map(item => (
              <Link
                key={item.label}
                to={item.to}
                className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
                  item.done
                    ? 'bg-success/6 border-success/25 text-main-text'
                    : 'bg-ivory/70 border-ice-silver hover:border-aubergine/30 hover:bg-lavender-light/50'
                }`}
              >
                {item.done ? (
                  <CheckCircle2 size={18} className="text-success flex-shrink-0" />
                ) : (
                  <Circle size={18} className="text-aubergine/40 flex-shrink-0" />
                )}
                <span className={`text-sm font-ui flex-1 ${item.done ? 'line-through text-secondary-text' : 'text-aubergine font-medium'}`}>
                  {item.label}
                </span>
                <ArrowRight size={14} className="text-secondary-text" />
              </Link>
            ))}
          </div>
        </div>

        {/* Date & Personal Progress Card */}
        <TiltCard
          tone="dark"
          maxTilt={5}
          wrapperClassName="lg:col-span-3 h-full"
          className="h-full rounded-2xl bg-aubergine-radial text-white p-6 shadow-3d flex flex-col justify-between relative overflow-hidden"
        >
          <div
            aria-hidden="true"
            className="absolute -right-8 -bottom-8 w-32 h-32 rounded-full bg-marigold/15 blur-xl"
          />
          <div>
            <p className="text-[11px] font-ui font-semibold uppercase tracking-widest text-marigold">
              {format(new Date(), 'MMMM yyyy')}
            </p>
            <p className="text-4xl font-heading font-bold text-white mt-1">
              {format(new Date(), 'EEE d')}
            </p>
            <p className="text-xs text-lavender/75 mt-1">
              Personal Wellbeing Progress
            </p>
          </div>
          <div className="mt-6">
            <div className="flex justify-between text-xs font-ui mb-2">
              <span className="text-lavender/80">Completion</span>
              <span className="font-bold text-marigold">{completionPct}%</span>
            </div>
            <div className="h-2.5 bg-white/15 rounded-full overflow-hidden">
              <div
                className="h-full bg-marigold rounded-full transition-all duration-700"
                style={{ width: `${completionPct}%` }}
              />
            </div>
            <Link
              to="/student/activities"
              className="inline-flex items-center gap-1.5 text-xs font-ui font-semibold text-white hover:text-marigold mt-4 transition-colors"
            >
              View full progress <ArrowRight size={13} />
            </Link>
          </div>
        </TiltCard>
      </motion.div>

      {/* Row 2: Mood Trend Chart + Quick Actions */}
      <motion.div variants={fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ChartCard
          title="Your Mood Trend"
          subtitle="Daily emotional wellbeing scale (1 = Very Low, 5 = Excellent)"
          className="lg:col-span-7"
          action={
            <div className="flex gap-1 p-1 rounded-xl bg-lavender-light border border-lavender">
              {([7, 14] as const).map(days => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setMoodDays(days)}
                  className={`px-3 py-1 rounded-lg text-xs font-ui font-semibold transition-all ${
                    moodDays === days
                      ? 'bg-aubergine text-white shadow-sm'
                      : 'text-secondary-text hover:text-aubergine'
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>
          }
        >
          {chartData.length === 0 ? (
            <div className="h-[220px] flex flex-col items-center justify-center text-center px-4">
              <SmilePlus size={28} className="text-aubergine/40 mb-2" />
              <p className="text-sm font-ui font-semibold text-aubergine">No mood trend recorded yet</p>
              <p className="text-xs text-secondary-text mt-1 mb-4">
                Log your daily mood to start visualising emotional patterns.
              </p>
              <Link to="/student/assessments" className="btn-secondary btn-sm rounded-full">
                Log Today&apos;s Mood
              </Link>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 8, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="studentMoodFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3A0F34" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#E6E0F0" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE3E8" vertical={false} />
                <XAxis dataKey="shortDate" tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val: number) => [val, 'Mood Level']} />
                <Area
                  type="monotone"
                  dataKey="mood"
                  stroke="#3A0F34"
                  strokeWidth={2.5}
                  fill="url(#studentMoodFill)"
                  dot={{ r: 3.5, fill: '#EAAA00', stroke: '#3A0F34', strokeWidth: 1.5 }}
                  activeDot={{ r: 5.5, fill: '#EAAA00' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Quick Actions */}
        <div className="card p-6 lg:col-span-5 bg-white flex flex-col justify-between">
          <div className="mb-4">
            <h2 className="text-base font-ui font-bold text-aubergine">Quick Actions</h2>
            <p className="text-xs text-secondary-text mt-0.5">Jump directly into support &amp; tools</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Book Appointment', icon: Calendar, to: '/student/face-to-face', highlight: true },
              { label: 'Take Assessment', icon: BarChart2, to: '/student/assessments', highlight: false },
              { label: 'Chat Counsellor', icon: MessageSquare, to: '/student/chat', highlight: false },
              { label: 'Join Workshop', icon: GraduationCap, to: '/student/workshops', highlight: false },
              { label: 'Self-Help Centre', icon: BookOpen, to: '/student/self-help', highlight: false },
              { label: '24×7 Live Help', icon: Video, to: '/student/live-counselling', highlight: false },
            ].map(action => (
              <Link
                key={action.label}
                to={action.to}
                className={`group flex items-center gap-3 p-3.5 rounded-xl border text-xs font-ui font-semibold transition-all duration-200 hover:-translate-y-0.5 ${
                  action.highlight
                    ? 'bg-marigold text-aubergine-950 border-marigold shadow-marigold hover:bg-marigold-400'
                    : 'bg-lavender-light/50 border-ice-silver text-aubergine hover:border-aubergine/30 hover:bg-lavender hover:shadow-card'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    action.highlight ? 'bg-aubergine/10 text-aubergine-950' : 'bg-white text-aubergine shadow-sm'
                  }`}
                >
                  <action.icon size={15} />
                </div>
                <span className="leading-tight">{action.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Row 3: Upcoming Counselling Sessions + Recent Activities + Notifications */}
      <motion.div variants={fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Counselling Sessions */}
        <div className="card p-6 lg:col-span-5 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-ui font-bold text-aubergine">Upcoming Counselling</h2>
            <Link to="/student/appointments" className="text-xs font-ui font-semibold text-aubergine hover:underline flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>

          {upcoming.length === 0 ? (
            <div className="text-center py-8 px-4 rounded-2xl bg-lavender-light/50 border border-lavender">
              <Calendar size={26} className="text-aubergine/50 mx-auto mb-2" />
              <p className="text-sm font-ui font-semibold text-aubergine">No upcoming sessions</p>
              <p className="text-xs text-secondary-text mt-1 mb-4">Schedule a session whenever you&apos;d like support.</p>
              <Link to="/student/face-to-face" className="btn-primary btn-sm rounded-full">
                Book Session
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.slice(0, 3).map(apt => (
                <div
                  key={apt.id as string}
                  className="flex items-center gap-3.5 p-3.5 rounded-xl bg-lavender-light/45 border border-lavender"
                >
                  <div className="w-10 h-10 bg-aubergine text-marigold rounded-xl flex items-center justify-center flex-shrink-0">
                    {apt.type === 'face-to-face' ? (
                      <Users size={18} />
                    ) : apt.type === 'chat' ? (
                      <MessageSquare size={18} />
                    ) : (
                      <Video size={18} />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-ui font-bold text-aubergine truncate">
                      {apt.counsellor_name as string}
                    </p>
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

        {/* Recent Activities */}
        <div className="card p-6 lg:col-span-4 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-ui font-bold text-aubergine">Recent Activities</h2>
            <Link to="/student/activities" className="text-xs font-ui font-semibold text-aubergine hover:underline">
              History
            </Link>
          </div>
          {recentActivities.length === 0 ? (
            <div className="text-center py-8 text-xs text-secondary-text">
              Complete a self-help exercise or assessment to see your activity log here.
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivities.slice(0, 4).map(act => (
                <div key={act.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-ivory border border-ice-silver/70">
                  <div className="w-8 h-8 rounded-lg bg-lavender text-aubergine flex items-center justify-center flex-shrink-0">
                    <ActivityIcon size={14} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-ui font-semibold text-aubergine truncate">{act.title}</p>
                    <p className="text-[11px] text-secondary-text">
                      {format(parseISO(act.date), 'MMM d')} · <span className="capitalize">{act.type.replace('-', ' ')}</span>
                    </p>
                  </div>
                  <StatusBadge status={act.status} size="sm" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="card p-6 lg:col-span-3 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-ui font-bold text-aubergine flex items-center gap-1.5">
              <Bell size={15} className="text-marigold-600" /> Alerts
            </h2>
            <Link to="/student/notifications" className="text-xs font-ui font-semibold text-aubergine hover:underline">
              View all
            </Link>
          </div>
          {notifications.length === 0 ? (
            <p className="text-xs text-secondary-text text-center py-8">You&apos;re all caught up.</p>
          ) : (
            <div className="space-y-3">
              {notifications.map(n => (
                <div key={n.id} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-lavender-light/40">
                  <div className="w-2 h-2 bg-marigold rounded-full flex-shrink-0 mt-1.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-ui font-semibold text-aubergine truncate">{n.title}</p>
                    <p className="text-[11px] text-secondary-text line-clamp-2 mt-0.5">{n.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* Row 4: Recommended Resources + Upcoming Workshops + Editorial Reflection */}
      <motion.div variants={fadeUp} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recommended Resources */}
        <div className="card p-6 lg:col-span-4 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-ui font-bold text-aubergine">Recommended Resources</h2>
            <Link to="/resources" className="text-xs font-ui font-semibold text-aubergine hover:underline">
              Browse
            </Link>
          </div>
          {recommendedResources.length === 0 ? (
            <p className="text-xs text-secondary-text text-center py-6">No featured resources available</p>
          ) : (
            <div className="space-y-3">
              {recommendedResources.map(r => (
                <Link
                  key={r.id}
                  to="/resources"
                  className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-lavender-light/60 transition-colors group"
                >
                  <div className="w-9 h-9 bg-lavender rounded-xl flex items-center justify-center flex-shrink-0 text-aubergine">
                    <BookOpen size={15} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-ui font-semibold text-aubergine group-hover:underline line-clamp-1">
                      {r.title}
                    </p>
                    <p className="text-[11px] text-secondary-text capitalize">
                      {r.type}{r.readTime ? ` · ${r.readTime} min read` : ''}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Workshops */}
        <div className="card p-6 lg:col-span-4 bg-white">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-ui font-bold text-aubergine">Upcoming Workshops</h2>
            <Link to="/student/workshops" className="text-xs font-ui font-semibold text-aubergine hover:underline">
              All workshops
            </Link>
          </div>
          {workshops.length === 0 ? (
            <p className="text-xs text-secondary-text text-center py-6">No upcoming workshops scheduled</p>
          ) : (
            <div className="space-y-3">
              {workshops.slice(0, 2).map(ws => (
                <div key={ws.id as string} className="p-3.5 rounded-xl bg-ivory border border-ice-silver/80">
                  <p className="text-xs font-ui font-bold text-aubergine line-clamp-1">{ws.title as string}</p>
                  <div className="flex items-center justify-between mt-2 text-[11px] text-secondary-text">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={11} /> {format(parseISO(ws.date as string), 'MMM d')} · {ws.time as string}
                    </span>
                    <span className="font-ui font-semibold text-mocha capitalize">{ws.mode as string}</span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar
                      value={ws.registered as number}
                      max={ws.capacity as number}
                      size="sm"
                      color="warning"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Editorial Reflection Card */}
        <TiltCard
          tone="lavender"
          maxTilt={5}
          wrapperClassName="lg:col-span-4 h-full"
          className="h-full rounded-2xl bg-gradient-to-br from-lavender via-lavender-light to-platinum-light border border-lavender-muted p-7 flex flex-col justify-between"
        >
          <span className="text-4xl font-editorial text-aubergine/30 leading-none select-none">&ldquo;</span>
          <p className="text-lg font-editorial italic font-semibold text-aubergine leading-relaxed my-3">
            Small steps today build a stronger, calmer you tomorrow.
          </p>
          <div className="flex items-center justify-between pt-3 border-t border-aubergine/10">
            <span className="text-[11px] font-ui font-semibold uppercase tracking-wider text-mocha">
              Daily Reflection
            </span>
            <Link to="/student/self-help" className="text-xs font-ui font-bold text-aubergine hover:underline">
              Try a 5-min exercise →
            </Link>
          </div>
        </TiltCard>
      </motion.div>
    </motion.div>
  );
};
