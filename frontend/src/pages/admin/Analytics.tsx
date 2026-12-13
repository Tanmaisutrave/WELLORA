import React, { useState } from 'react';
import { Download, TrendingUp, Users, Calendar, Award, X } from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, PieChart, Pie, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';
import { format } from 'date-fns';
import { ChartCard } from '../../components/common/ChartCard';
import { StatCard } from '../../components/common/StatCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { analyticsService } from '../../services/analyticsService';

const UTIL_COLORS = ['#3A0F34', '#EAAA00', '#6F4E37', '#9B5B91', '#2E7D5B'];

function csvCell(v: unknown): string {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export const Analytics: React.FC = () => {
  const [period, setPeriod] = useState<'monthly' | 'weekly'>('monthly');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');

  const isInvalidRange = Boolean(dateFrom && dateTo && dateFrom > dateTo);

  const { data, isLoading, error, refetch } = useApi(
    () =>
      analyticsService.getFullAnalytics({
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      }),
    [dateFrom, dateTo],
    { enabled: !isInvalidRange },
  );

  if (isLoading && !data) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Analytics &amp; Reports</h1></div>
        <LoadingSkeleton rows={6} />
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Analytics &amp; Reports</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const stats = data?.dashboard_stats;
  const monthly = data?.monthly_engagement ?? [];
  const utilData = data?.service_utilisation ?? [];
  const weeklyTrend = data?.weekly_engagement_trend ?? [];
  const workshopAtt = data?.workshop_attendance ?? [];
  const trainingProg = data?.training_progress ?? [];
  const wellbeingDomains = data?.wellbeing_domains ?? [];
  const counselling = data?.counselling_metrics;

  const studentsTrend = stats?.trends?.students;
  const sessionsTrend = stats?.trends?.sessions;
  const workshopsTrend = stats?.trends?.workshops;
  const wellbeingTrend = stats?.trends?.wellbeing;

  const hasWellbeingData =
    (stats?.avg_wellbeing_score ?? 0) > 0 ||
    (stats?.mood_entries_count ?? 0) > 0 ||
    (stats?.assessment_submissions_count ?? 0) > 0;

  const hasTimelineData =
    period === 'monthly'
      ? monthly.some(m => m.sessions > 0 || m.workshops > 0 || m.trainings > 0 || m.selfHelp > 0 || m.assessments > 0)
      : weeklyTrend.some(w => w.students > 0 || w.activities > 0);

  const exportReport = () => {
    const rows: unknown[][] = [
      ['WELLORA Analytics Report', `Generated: ${format(new Date(), 'dd MMM yyyy')}`],
      ['Date Range', dateFrom || 'Start', dateTo || 'Present'],
      [],
      ['Summary Statistics'],
      ['Total Students', stats?.total_students ?? 0],
      ['Active Students', stats?.active_students ?? 0],
      ['Total Counselling Requests', counselling?.total_requests ?? stats?.total_counselling_requests ?? 0],
      ['Confirmed Appointments', counselling?.confirmed_appointments ?? 0],
      ['Completed Counselling Sessions', counselling?.completed_sessions ?? stats?.total_sessions ?? 0],
      ['Cancelled Appointments', counselling?.cancelled_appointments ?? stats?.cancelled_appointments ?? 0],
      ['Workshop Registrations', stats?.workshop_registrations ?? 0],
      ['Workshop Attendance', stats?.workshop_attendance_count ?? 0],
      ['Workshop Participation Rate (%)', stats?.workshop_participation_rate ?? 0],
      ['Training Enrollments', stats?.training_enrollments ?? 0],
      ['Completed Trainings', stats?.completed_trainings ?? 0],
      ['Avg Training Progress (%)', stats?.avg_training_progress ?? 0],
      ['Avg Wellbeing Score', stats?.avg_wellbeing_score ?? 0],
      ['Mood Entries', stats?.mood_entries_count ?? 0],
      ['Assessment Submissions', stats?.assessment_submissions_count ?? 0],
      [],
      ['Wellbeing Domains'],
      ['Domain', 'Score (0-100)', 'Samples'],
      ...wellbeingDomains.map(d => [d.metric, d.value, d.sample_count]),
      [],
      ['Workshop Attendance'],
      ['Workshop', 'Capacity', 'Registered', 'Attended', 'Participation Rate (%)'],
      ...workshopAtt.map(w => [w.workshop, w.capacity, w.registered, w.attended, w.participation_rate]),
      [],
      ['Training Progress'],
      ['Training', 'Enrolled', 'Completed', 'In Progress', 'Avg Progress (%)'],
      ...trainingProg.map(t => [t.training, t.enrolled, t.completed, t.inProgress, t.avgProgress]),
      [],
      ['Monthly Engagement'],
      ['Month', 'Sessions', 'Workshops', 'Trainings', 'Self-Help', 'Assessments'],
      ...monthly.map(r => [r.month, r.sessions, r.workshops, r.trainings, r.selfHelp, r.assessments]),
    ];
    const csv = rows.map(r => r.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wellora-analytics-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Report exported', 'Analytics report saved as CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h1 className="page-title">Analytics &amp; Reports</h1>
            <p className="page-subtitle">University-wide platform engagement and wellbeing performance insights</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-white border border-ice-silver rounded-xl px-3 py-1.5">
              <span className="text-xs font-ui text-secondary-text">From</span>
              <input
                type="date"
                aria-label="Filter start date"
                value={dateFrom}
                onChange={e => setDateFrom(e.target.value)}
                className="text-xs font-ui text-aubergine bg-transparent focus:outline-none"
              />
              <span className="text-xs font-ui text-secondary-text">To</span>
              <input
                type="date"
                aria-label="Filter end date"
                value={dateTo}
                onChange={e => setDateTo(e.target.value)}
                className="text-xs font-ui text-aubergine bg-transparent focus:outline-none"
              />
              {(dateFrom || dateTo) && (
                <button
                  type="button"
                  onClick={() => { setDateFrom(''); setDateTo(''); }}
                  aria-label="Clear date filters"
                  className="text-secondary-text hover:text-aubergine p-0.5"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex gap-1 p-1 bg-white border border-ice-silver rounded-xl">
              {(['monthly', 'weekly'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1.5 text-xs font-ui font-semibold rounded-lg capitalize transition-all ${
                    period === p ? 'bg-aubergine text-white shadow-sm' : 'text-secondary-text'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <button onClick={exportReport} className="btn-marigold btn-sm rounded-full">
              <Download size={15} /> Export CSV
            </button>
          </div>
        </div>
        {isInvalidRange && (
          <p className="text-xs text-error mt-2 font-medium">
            Start date must be earlier than or equal to end date.
          </p>
        )}
      </div>

      {/* Top 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Students"
          value={(stats?.total_students ?? 0).toLocaleString()}
          icon={<Users size={20} />}
          color="primary"
          trend={studentsTrend?.value != null ? { value: studentsTrend.value, label: studentsTrend.label } : undefined}
          subtitle={studentsTrend?.value == null ? `${stats?.active_students ?? 0} active · No prior period data` : `${stats?.active_students ?? 0} active`}
        />
        <StatCard
          title="Counselling Sessions"
          value={stats?.total_sessions ?? 0}
          icon={<Calendar size={20} />}
          color="teal"
          trend={sessionsTrend?.value != null ? { value: sessionsTrend.value, label: sessionsTrend.label } : undefined}
          subtitle={
            sessionsTrend?.value == null
              ? `${counselling?.confirmed_appointments ?? 0} confirmed · ${counselling?.cancelled_appointments ?? 0} cancelled`
              : `${counselling?.total_requests ?? 0} requests · ${counselling?.cancelled_appointments ?? 0} cancelled`
          }
        />
        <StatCard
          title="Workshop Participants"
          value={stats?.workshop_participants ?? 0}
          icon={<Award size={20} />}
          color="success"
          trend={workshopsTrend?.value != null ? { value: workshopsTrend.value, label: workshopsTrend.label } : undefined}
          subtitle={`${stats?.workshop_attendance_count ?? 0}/${stats?.workshop_registrations ?? 0} attended (${stats?.workshop_participation_rate ?? 0}%)`}
        />
        <StatCard
          title="Avg Wellbeing Score"
          value={hasWellbeingData ? `${stats?.avg_wellbeing_score ?? 0}/100` : 'No data'}
          icon={<TrendingUp size={20} />}
          color="warning"
          trend={wellbeingTrend?.value != null ? { value: wellbeingTrend.value, label: wellbeingTrend.label } : undefined}
          subtitle={
            !hasWellbeingData
              ? 'Insufficient wellbeing data'
              : `${stats?.mood_entries_count ?? 0} mood logs · ${stats?.assessment_submissions_count ?? 0} assessments`
          }
        />
      </div>

      {/* Compact Secondary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {[
          { label: 'Counselling Requests', value: counselling?.total_requests ?? 0 },
          { label: 'Confirmed Appts', value: counselling?.confirmed_appointments ?? 0 },
          { label: 'Cancelled Appts', value: counselling?.cancelled_appointments ?? 0 },
          { label: 'Activities Completed', value: `${stats?.completed_activities ?? 0}/${stats?.total_activities ?? 0}` },
          { label: 'Workshop Rate', value: `${stats?.workshop_participation_rate ?? 0}%` },
          { label: 'Avg Training Progress', value: `${stats?.avg_training_progress ?? 0}%` },
        ].map(item => (
          <div key={item.label} className="card p-4 bg-white">
            <p className="text-[11px] font-ui text-secondary-text">{item.label}</p>
            <p className="text-lg font-ui font-extrabold text-aubergine mt-1">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Main Engagement Timeline */}
      <ChartCard title="Platform Engagement Over Time" subtitle="All service types combined">
        {hasTimelineData ? (
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={period === 'monthly' ? monthly : weeklyTrend} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
              <defs>
                <linearGradient id="gSess" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3A0F34" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#3A0F34" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gSelf" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EAAA00" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#EAAA00" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#DDE3E8" vertical={false} />
              <XAxis dataKey={period === 'monthly' ? 'month' : 'week'} tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              {period === 'monthly' ? (
                <>
                  <Area type="monotone" dataKey="sessions" stroke="#3A0F34" fill="url(#gSess)" strokeWidth={2.5} name="Counselling" />
                  <Area type="monotone" dataKey="selfHelp" stroke="#EAAA00" fill="url(#gSelf)" strokeWidth={2.2} name="Self-Help" />
                  <Area type="monotone" dataKey="workshops" stroke="#6F4E37" fill="none" strokeWidth={1.8} name="Workshops" />
                  <Area type="monotone" dataKey="assessments" stroke="#9B5B91" fill="none" strokeWidth={1.6} strokeDasharray="4 3" name="Assessments" />
                </>
              ) : (
                <>
                  <Area type="monotone" dataKey="students" stroke="#3A0F34" fill="url(#gSess)" strokeWidth={2.5} name="Active Students" />
                  <Area type="monotone" dataKey="activities" stroke="#EAAA00" fill="url(#gSelf)" strokeWidth={2.2} name="Total Activities" />
                </>
              )}
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[260px] flex items-center justify-center text-sm text-secondary-text">
            No engagement data recorded for the selected period.
          </div>
        )}
      </ChartCard>

      {/* Workshop Attendance & Wellbeing Domains */}
      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard title="Workshop Attendance" subtitle="Capacity, registrations vs attendance">
          {workshopAtt.length > 0 ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={workshopAtt} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#DDE3E8" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
                <YAxis dataKey="workshop" type="category" tick={{ fontSize: 10, fill: '#6A5B68' }} width={110} axisLine={false} tickLine={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} iconSize={8} />
                <Bar dataKey="capacity" fill="#DDE3E8" name="Capacity" radius={[0, 3, 3, 0]} />
                <Bar dataKey="registered" fill="#EAAA00" name="Registered" radius={[0, 3, 3, 0]} />
                <Bar dataKey="attended" fill="#3A0F34" name="Attended" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[230px] flex items-center justify-center text-sm text-secondary-text">
              No workshops found for this period.
            </div>
          )}
        </ChartCard>

        <ChartCard title="Student Wellbeing Domains" subtitle="Derived from recorded assessments, mood & activity data">
          {wellbeingDomains.length >= 3 ? (
            <ResponsiveContainer width="100%" height={230}>
              <RadarChart data={wellbeingDomains}>
                <PolarGrid stroke="#DDE3E8" />
                <PolarAngleAxis dataKey="metric" tick={{ fontSize: 10, fill: '#6A5B68' }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 9 }} />
                <Radar name="Score" dataKey="value" stroke="#3A0F34" fill="#3A0F34" fillOpacity={0.18} strokeWidth={2} />
                <Tooltip formatter={(v: number) => [`${v}/100`, 'Score']} />
              </RadarChart>
            </ResponsiveContainer>
          ) : wellbeingDomains.length > 0 ? (
            <div className="h-[230px] flex flex-col justify-center space-y-4 px-2">
              {wellbeingDomains.map(d => (
                <div key={d.metric}>
                  <div className="flex items-center justify-between text-xs font-ui mb-1">
                    <span className="text-secondary-text">{d.metric} ({d.sample_count} samples)</span>
                    <span className="font-bold text-aubergine">{d.value}/100</span>
                  </div>
                  <div className="h-2 bg-lavender-light rounded-full overflow-hidden">
                    <div className="h-full bg-aubergine rounded-full" style={{ width: `${Math.min(100, d.value)}%` }} />
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-secondary-text text-center pt-1">
                Radar view displays once at least 3 wellbeing domains have recorded data.
              </p>
            </div>
          ) : (
            <div className="h-[230px] flex items-center justify-center text-sm text-secondary-text text-center px-4">
              Insufficient wellbeing assessment or mood data for the selected period.
            </div>
          )}
        </ChartCard>
      </div>

      {/* Service Utilisation Split & Training Progress */}
      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard title="Service Utilisation Split" subtitle="Percentage of total engagement">
          {utilData.length > 0 ? (
            <div className="flex flex-col md:flex-row items-center gap-6">
              <div className="flex-shrink-0">
                <PieChart width={190} height={190}>
                  <Pie data={utilData} cx={95} cy={95} innerRadius={52} outerRadius={84} paddingAngle={3} dataKey="value">
                    {utilData.map((_, i) => (
                      <Cell key={i} fill={UTIL_COLORS[i % UTIL_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`${v}%`, '']} />
                </PieChart>
              </div>
              <div className="space-y-2.5 flex-1 w-full">
                {utilData.map((s, i) => (
                  <div key={s.name} className="flex items-center gap-2.5 text-xs font-ui">
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: UTIL_COLORS[i % UTIL_COLORS.length] }}
                    />
                    <span className="text-secondary-text flex-1">{s.name} ({s.count})</span>
                    <span className="font-bold text-aubergine">{s.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="h-[190px] flex items-center justify-center text-sm text-secondary-text">
              No service utilisation recorded yet.
            </div>
          )}
        </ChartCard>

        <ChartCard title="Training Programme Progress" subtitle="Enrolment & completion breakdown">
          {trainingProg.length > 0 ? (
            <div className="space-y-4 mt-1">
              {trainingProg.map(tr => {
                const denom = tr.enrolled > 0 ? tr.enrolled : 1;
                return (
                  <div key={tr.training}>
                    <div className="flex items-center justify-between text-xs font-ui mb-1.5">
                      <span className="text-secondary-text truncate max-w-[200px]">{tr.training}</span>
                      <span className="font-bold text-aubergine flex-shrink-0 ml-2">
                        {tr.completed}/{tr.enrolled} ({tr.avgProgress}% avg)
                      </span>
                    </div>
                    <div className="h-2.5 bg-lavender-light rounded-full overflow-hidden">
                      <div className="h-full flex">
                        <div className="bg-aubergine" style={{ width: `${(tr.completed / denom) * 100}%` }} />
                        <div className="bg-marigold" style={{ width: `${(tr.inProgress / denom) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="h-[190px] flex items-center justify-center text-sm text-secondary-text">
              No training programme enrolments found.
            </div>
          )}
        </ChartCard>
      </div>
    </div>
  );
};
