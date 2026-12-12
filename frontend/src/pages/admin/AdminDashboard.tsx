import React from 'react';
import { Users, UserCheck, Calendar, GraduationCap, Award, TrendingUp, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend
} from 'recharts';
import { StatCard } from '../../components/common/StatCard';
import { ChartCard } from '../../components/common/ChartCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { useApi } from '../../hooks/useApi';
import { analyticsService } from '../../services/analyticsService';

export const AdminDashboard: React.FC = () => {
  const { data, isLoading, error, refetch } = useApi(
    () => analyticsService.getFullAnalytics(), []
  );

  if (isLoading) return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-heading font-bold text-main-text">University Admin Dashboard</h1></div>
      <LoadingSkeleton rows={6} />
    </div>
  );
  if (error) return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-heading font-bold text-main-text">University Admin Dashboard</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  const stats     = data?.dashboard_stats;
  const monthly   = data?.monthly_engagement ?? [];
  const utilData  = data?.service_utilisation ?? [];
  const hasMonthlyActivity = monthly.some(
    (m) => m.sessions > 0 || m.workshops > 0 || m.trainings > 0 || m.selfHelp > 0 || m.assessments > 0,
  );
  const studentsTrend = stats?.trends?.students;
  const sessionsTrend = stats?.trends?.sessions;
  const wellbeingTrend = stats?.trends?.wellbeing;
  const workshopsTrend = stats?.trends?.workshops;
  const hasWellbeingData =
    (stats?.avg_wellbeing_score ?? 0) > 0 ||
    (stats?.mood_entries_count ?? 0) > 0 ||
    (stats?.assessment_submissions_count ?? 0) > 0;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-main-text">University Admin Dashboard</h1>
        <p className="text-sm text-secondary-text mt-1">Platform-wide overview and analytics</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Registered Students"
          value={(stats?.total_students ?? 0).toLocaleString()}
          icon={<Users size={18} />}
          color="primary"
          trend={studentsTrend?.value != null ? { value: studentsTrend.value, label: studentsTrend.label } : undefined}
          subtitle={studentsTrend?.value == null ? `${stats?.active_students ?? 0} active · No prior period data` : `${stats?.active_students ?? 0} active`}
        />
        <StatCard
          title="Counsellors"
          value={stats?.total_counsellors ?? 0}
          icon={<UserCheck size={18} />}
          color="teal"
          subtitle="Active counselling staff"
        />
        <StatCard
          title="Total Sessions"
          value={stats?.total_sessions ?? 0}
          icon={<Calendar size={18} />}
          color="success"
          trend={sessionsTrend?.value != null ? { value: sessionsTrend.value, label: sessionsTrend.label } : undefined}
          subtitle={sessionsTrend?.value == null ? `${stats?.cancelled_appointments ?? 0} cancelled · No prior period data` : `${stats?.cancelled_appointments ?? 0} cancelled`}
        />
        <StatCard
          title="Avg. Wellbeing Score"
          value={hasWellbeingData ? `${stats?.avg_wellbeing_score ?? 0}/100` : 'No data'}
          icon={<TrendingUp size={18} />}
          color="warning"
          trend={wellbeingTrend?.value != null ? { value: wellbeingTrend.value, label: wellbeingTrend.label } : undefined}
          subtitle={
            !hasWellbeingData
              ? 'Insufficient wellbeing data'
              : wellbeingTrend?.value == null
                ? `${stats?.mood_entries_count ?? 0} mood logs · ${stats?.assessment_submissions_count ?? 0} assessments`
                : undefined
          }
        />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard
          title="Workshop Participants"
          value={stats?.workshop_participants ?? 0}
          icon={<GraduationCap size={18} />}
          color="primary"
          trend={workshopsTrend?.value != null ? { value: workshopsTrend.value, label: workshopsTrend.label } : undefined}
          subtitle={`${stats?.workshop_attendance_count ?? 0} attended (${stats?.workshop_participation_rate ?? 0}%)`}
        />
        <StatCard
          title="Training Enrollments"
          value={stats?.training_enrollments ?? 0}
          icon={<Award size={18} />}
          color="teal"
          subtitle={`${stats?.completed_trainings ?? 0} completed · ${stats?.avg_training_progress ?? 0}% avg`}
        />
        <StatCard
          title="Active Sessions"
          value={stats?.active_sessions ?? 0}
          icon={<Calendar size={18} />}
          color="success"
          subtitle={`${stats?.total_counselling_requests ?? 0} total requests`}
        />
        <StatCard
          title="Pending Requests"
          value={stats?.pending_requests ?? 0}
          icon={<Users size={18} />}
          color="warning"
          subtitle={`${stats?.activity_participation ?? 0} activity records`}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-5 mb-6">
        <ChartCard title="Monthly Engagement Trend" subtitle="Sessions, workshops & trainings" className="lg:col-span-2">
          {hasMonthlyActivity ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={monthly}>
                <defs>
                  <linearGradient id="gSessions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#173D35" stopOpacity={0.15} /><stop offset="95%" stopColor="#173D35" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gWorkshops" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#477C70" stopOpacity={0.15} /><stop offset="95%" stopColor="#477C70" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#758078' }} />
                <YAxis tick={{ fontSize: 11, fill: '#758078' }} />
                <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="sessions"  stroke="#173D35" fill="url(#gSessions)"  strokeWidth={2} name="Sessions" />
                <Area type="monotone" dataKey="workshops" stroke="#477C70" fill="url(#gWorkshops)" strokeWidth={2} name="Workshops" />
                <Area type="monotone" dataKey="selfHelp"  stroke="#5C9B78" fill="none" strokeWidth={1.5} strokeDasharray="4 2" name="Self-Help" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-sm text-secondary-text">
              No engagement records found for this period.
            </div>
          )}
        </ChartCard>

        <ChartCard title="Service Utilisation" subtitle="Current period">
          {utilData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={utilData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                  {utilData.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => [`${v}%`, '']} />
                <Legend wrapperStyle={{ fontSize: 10 }} iconSize={8} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-sm text-secondary-text">
              No service utilisation data recorded yet.
            </div>
          )}
        </ChartCard>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-main-text">Quick Actions</h3>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'User Management',     icon: Users,       to: '/admin/users',      desc: 'Manage students & counsellors' },
              { label: 'Activity Monitoring', icon: TrendingUp,  to: '/admin/activities', desc: 'Track platform engagement' },
              { label: 'Services & Programs', icon: GraduationCap,to: '/admin/services',  desc: 'Manage workshops & trainings' },
              { label: 'Analytics & Reports', icon: Award,       to: '/admin/analytics',  desc: 'Full analytics dashboard' },
            ].map(a => (
              <Link key={a.label} to={a.to} className="p-4 border border-border rounded-lg hover:border-primary/30 hover:bg-mint/30 transition-all group">
                <div className="w-8 h-8 bg-mint rounded-lg flex items-center justify-center mb-2 group-hover:bg-primary/10 transition-colors">
                  <a.icon size={16} className="text-primary" />
                </div>
                <p className="text-sm font-semibold text-main-text">{a.label}</p>
                <p className="text-xs text-secondary-text mt-0.5">{a.desc}</p>
              </Link>
            ))}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-main-text">Platform Summary</h3>
            <Link to="/admin/analytics" className="text-xs text-primary hover:underline flex items-center gap-1">
              Full report <ArrowRight size={12} />
            </Link>
          </div>
          <div className="space-y-3">
            {utilData.length > 0 ? utilData.map(s => (
              <div key={s.name} className="flex items-center gap-3">
                <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: s.color }} />
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-secondary-text">{s.name} ({s.count})</span>
                    <span className="font-medium text-main-text">{s.value}%</span>
                  </div>
                  <div className="h-1.5 bg-border rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${s.value}%`, background: s.color }} />
                  </div>
                </div>
              </div>
            )) : (
              <p className="text-sm text-secondary-text py-6 text-center">
                No service usage recorded yet.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
