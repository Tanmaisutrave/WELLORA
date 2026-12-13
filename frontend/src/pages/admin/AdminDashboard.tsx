import React from 'react';
import {
  Users, UserCheck, Calendar, GraduationCap, Award,
  TrendingUp, ArrowRight, Mail, Activity, Sparkles
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell
} from 'recharts';
import { format } from 'date-fns';
import { StatCard } from '../../components/common/StatCard';
import { ChartCard } from '../../components/common/ChartCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { WellnessScoreRing } from '../../components/common/WellnessScoreRing';
import { useApi } from '../../hooks/useApi';
import { analyticsService } from '../../services/analyticsService';
import { contactService } from '../../services/contactService';
import type { ContactEnquiryStatus } from '../../types';

const UTIL_COLORS = ['#3A0F34', '#EAAA00', '#6F4E37', '#9B5B91', '#2E7D5B'];

const enquiryBadgeVariant: Record<ContactEnquiryStatus, string> = {
  new: 'pending',
  in_progress: 'in-progress',
  resolved: 'completed',
};

export const AdminDashboard: React.FC = () => {
  const { data, isLoading, error, refetch } = useApi(
    () => analyticsService.getFullAnalytics(),
    []
  );

  const { data: enquiriesData } = useApi(
    () => contactService.listAdmin({ page_size: 4 }),
    []
  );

  if (isLoading) {
    return (
      <div>
        <div className="mb-6">
          <div className="h-9 bg-lavender rounded-xl w-72 mb-2 animate-pulse" />
          <div className="h-4 bg-ice-silver/70 rounded-lg w-52 animate-pulse" />
        </div>
        <LoadingSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Platform Overview</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const stats = data?.dashboard_stats;
  const monthly = data?.monthly_engagement ?? [];
  const utilData = data?.service_utilisation ?? [];
  const recentEnquiries = enquiriesData?.items ?? [];

  const hasMonthlyActivity = monthly.some(
    (m) => m.sessions > 0 || m.workshops > 0 || m.trainings > 0 || m.selfHelp > 0 || m.assessments > 0,
  );
  const studentsTrend = stats?.trends?.students;
  const sessionsTrend = stats?.trends?.sessions;
  const workshopsTrend = stats?.trends?.workshops;
  const hasWellbeingData =
    (stats?.avg_wellbeing_score ?? 0) > 0 ||
    (stats?.mood_entries_count ?? 0) > 0 ||
    (stats?.assessment_submissions_count ?? 0) > 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-7"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lavender text-aubergine text-[11px] font-ui font-semibold mb-2">
            <Sparkles size={12} className="text-marigold-600" />
            University Administration
          </span>
          <h1 className="page-title">Platform Overview</h1>
          <p className="page-subtitle">Monitor platform usage, student wellbeing, and campus service engagement</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/admin/users" className="btn-secondary btn-sm rounded-full">
            <Users size={14} /> Manage Users
          </Link>
          <Link to="/admin/analytics" className="btn-marigold btn-sm rounded-full">
            <TrendingUp size={14} /> Full Analytics
          </Link>
        </div>
      </div>

      {/* Primary KPI Row (4 Spacious Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Students"
          value={(stats?.total_students ?? 0).toLocaleString()}
          icon={<Users size={20} />}
          color="primary"
          trend={studentsTrend?.value != null ? { value: studentsTrend.value, label: studentsTrend.label } : undefined}
          subtitle={`${stats?.active_students ?? 0} active accounts`}
        />
        <StatCard
          title="Counsellors"
          value={stats?.total_counsellors ?? 0}
          icon={<UserCheck size={20} />}
          color="teal"
          subtitle={`${stats?.active_sessions ?? 0} active sessions · ${stats?.pending_requests ?? 0} pending`}
        />
        <StatCard
          title="Appointments"
          value={(stats?.total_sessions ?? 0).toLocaleString()}
          icon={<Calendar size={20} />}
          color="success"
          trend={sessionsTrend?.value != null ? { value: sessionsTrend.value, label: sessionsTrend.label } : undefined}
          subtitle={`${stats?.total_counselling_requests ?? 0} requests · ${stats?.cancelled_appointments ?? 0} cancelled`}
        />
        <StatCard
          title="Workshops"
          value={stats?.total_workshops ?? 0}
          icon={<GraduationCap size={20} />}
          color="warning"
          trend={workshopsTrend?.value != null ? { value: workshopsTrend.value, label: workshopsTrend.label } : undefined}
          subtitle={`${stats?.workshop_participants ?? 0} participants · ${stats?.workshop_participation_rate ?? 0}% attended`}
        />
      </div>

      {/* Row 2: User Engagement Area Chart + Wellbeing Assessments & Service Utilisation */}
      <div className="grid lg:grid-cols-12 gap-6">
        <ChartCard
          title="User Engagement Analytics"
          subtitle="Monthly activity across counselling sessions, workshops, and self-help"
          className="lg:col-span-7"
          action={
            <Link to="/admin/analytics" className="text-xs font-ui font-semibold text-aubergine hover:underline flex items-center gap-1">
              Details <ArrowRight size={12} />
            </Link>
          }
        >
          {hasMonthlyActivity ? (
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={monthly} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="adminSessFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3A0F34" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#3A0F34" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="adminWorkFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EAAA00" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#EAAA00" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE3E8" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="sessions" stroke="#3A0F34" fill="url(#adminSessFill)" strokeWidth={2.5} name="Sessions" />
                <Area type="monotone" dataKey="workshops" stroke="#EAAA00" fill="url(#adminWorkFill)" strokeWidth={2.2} name="Workshops" />
                <Area type="monotone" dataKey="selfHelp" stroke="#6F4E37" fill="none" strokeWidth={1.8} strokeDasharray="4 3" name="Self-Help" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[250px] flex items-center justify-center text-sm text-secondary-text">
              No engagement records found for this period.
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Wellbeing Assessments & Utilisation"
          subtitle="Platform wellbeing score and service share"
          className="lg:col-span-5"
        >
          <div className="grid sm:grid-cols-2 gap-4 items-center mb-4 pb-4 border-b border-ice-silver/70">
            <div className="flex items-center gap-3.5">
              <WellnessScoreRing
                score={hasWellbeingData ? stats?.avg_wellbeing_score ?? 0 : 0}
                size={92}
                strokeWidth={8}
                label={hasWellbeingData ? `${stats?.avg_wellbeing_score ?? 0}` : '—'}
                sublabel="Avg Score"
              />
              <div>
                <p className="text-xs font-ui font-bold text-aubergine">Assessments</p>
                <p className="text-lg font-ui font-extrabold text-aubergine">
                  {stats?.assessment_submissions_count ?? 0}
                </p>
                <p className="text-[11px] text-secondary-text">
                  {stats?.mood_entries_count ?? 0} mood logs
                </p>
              </div>
            </div>
            <div className="p-3.5 rounded-xl bg-lavender-light/70 border border-lavender">
              <p className="text-[11px] font-ui text-secondary-text">Training Enrolments</p>
              <p className="text-lg font-ui font-extrabold text-aubergine">
                {stats?.training_enrollments ?? 0}
              </p>
              <p className="text-[11px] text-mocha font-medium">
                {stats?.completed_trainings ?? 0} completed ({stats?.avg_training_progress ?? 0}% avg)
              </p>
            </div>
          </div>

          {utilData.length > 0 ? (
            <div className="grid grid-cols-2 gap-2 items-center">
              <ResponsiveContainer width="100%" height={140}>
                <PieChart>
                  <Pie data={utilData} cx="50%" cy="50%" innerRadius={38} outerRadius={58} paddingAngle={3} dataKey="value">
                    {utilData.map((_, i) => (
                      <Cell key={i} fill={UTIL_COLORS[i % UTIL_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${v}%`, '']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5">
                {utilData.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-2 text-[11px] font-ui">
                    <span
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: UTIL_COLORS[i % UTIL_COLORS.length] }}
                    />
                    <span className="text-secondary-text truncate flex-1">{s.name}</span>
                    <span className="font-bold text-aubergine">{s.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-secondary-text text-center py-6">No service utilisation data recorded yet.</p>
          )}
        </ChartCard>
      </div>

      {/* Row 3: Recent Enquiries + Quick Management */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Recent Enquiries */}
        <div className="card p-6 lg:col-span-6 bg-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-ui font-bold text-aubergine">Recent Enquiries</h2>
              <p className="text-xs text-secondary-text mt-0.5">Latest campus contact submissions</p>
            </div>
            <Link to="/admin/enquiries" className="text-xs font-ui font-semibold text-aubergine hover:underline flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {recentEnquiries.length === 0 ? (
            <div className="text-center py-8 rounded-2xl bg-lavender-light/40 border border-lavender">
              <Mail size={24} className="text-aubergine/40 mx-auto mb-2" />
              <p className="text-sm font-ui font-semibold text-aubergine">No enquiries yet</p>
              <p className="text-xs text-secondary-text mt-0.5">Submitted contact enquiries will appear here.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentEnquiries.map(enq => {
                const initials = enq.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
                return (
                  <Link
                    key={enq.id}
                    to="/admin/enquiries"
                    className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-ivory/70 border border-ice-silver/70 hover:border-aubergine/30 hover:bg-lavender-light/40 transition-all"
                  >
                    <div className="w-9 h-9 rounded-xl bg-aubergine text-marigold flex items-center justify-center text-xs font-ui font-bold flex-shrink-0">
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-ui font-bold text-aubergine truncate">{enq.name}</p>
                      <p className="text-xs text-secondary-text truncate capitalize">{enq.subject}</p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <StatusBadge status={enquiryBadgeVariant[enq.status]} size="sm" />
                      <p className="text-[10px] font-ui text-secondary-text mt-1">
                        {enq.createdAt ? format(new Date(enq.createdAt), 'MMM d') : ''}
                      </p>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Quick Management */}
        <div className="card p-6 lg:col-span-6 bg-white">
          <div className="mb-4">
            <h2 className="text-base font-ui font-bold text-aubergine">Quick Management</h2>
            <p className="text-xs text-secondary-text mt-0.5">Direct administration controls</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {[
              { label: 'User Management', icon: Users, to: '/admin/users', desc: 'Students, staff & account status' },
              { label: 'Services & Workshops', icon: GraduationCap, to: '/admin/services', desc: 'Create workshops & trainings' },
              { label: 'Activity Monitoring', icon: Activity, to: '/admin/activities', desc: 'Track engagement & export CSV' },
              { label: 'Analytics & Reports', icon: Award, to: '/admin/analytics', desc: 'Deep wellbeing & usage insights' },
            ].map(a => (
              <Link key={a.label} to={a.to} className="block h-full">
                <TiltCard
                  tone="lavender"
                  wrapperClassName="h-full"
                  className="p-4 rounded-2xl border border-ice-silver bg-lavender-light/40 hover:border-aubergine/30 hover:bg-lavender transition-all h-full"
                >
                  <div className="w-9 h-9 bg-white rounded-xl flex items-center justify-center mb-3 text-aubergine shadow-sm transition-all duration-300 group-hover:scale-110 group-hover:bg-aubergine group-hover:text-marigold">
                    <a.icon size={17} />
                  </div>
                  <p className="text-sm font-ui font-bold text-aubergine">{a.label}</p>
                  <p className="text-xs text-secondary-text mt-0.5">{a.desc}</p>
                </TiltCard>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
};
