import React, { useState, useMemo } from 'react';
import { Activity as ActivityIcon, CheckCircle2, Clock, TrendingUp, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SearchBar } from '../../components/common/SearchBar';
import { ProgressBar } from '../../components/common/ProgressBar';
import { ChartCard } from '../../components/common/ChartCard';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { activityService } from '../../services/activityService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { ActivityStatus, ActivityType, Achievement, Activity } from '../../types';

const typeLabels: Record<ActivityType, string> = {
  appointment: 'Counselling', workshop: 'Workshop', training: 'Training',
  'self-help': 'Self-Help', assessment: 'Assessment', 'chat-session': 'Chat',
};

const typeColor: Record<ActivityType, string> = {
  appointment: 'bg-lavender text-aubergine',
  workshop: 'bg-mocha-soft text-mocha',
  training: 'bg-marigold-100 text-marigold-800',
  'self-help': 'bg-success/10 text-success',
  assessment: 'bg-error/10 text-error',
  'chat-session': 'bg-lavender text-aubergine',
};

export const MyActivities: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ActivityStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all');
  const [chartView, setChartView] = useState<'weekly' | 'monthly'>('weekly');
  const [completingId, setCompletingId] = useState<string | null>(null);

  const { data: actData, isLoading: loadAct, error: errAct, refetch: refetchAct } =
    useApi<{ items: Activity[]; total: number; page: number }>(
      () => activityService.getMyActivities({ page_size: 100 }), []
    );

  const { data: summary, refetch: refetchSummary } =
    useApi(() => activityService.getMySummary(), []);

  const { data: achievements = [], isLoading: loadAch, refetch: refetchAch } =
    useApi<Achievement[]>(() => activityService.getMyAchievements(), []);

  const activities = useMemo(() => actData?.items ?? [], [actData?.items]);

  const filtered = useMemo(() => activities.filter(a => {
    const matchSearch = !search || a.title.toLowerCase().includes(search.toLowerCase()) || a.category?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchType = typeFilter === 'all' || a.type === typeFilter;
    return matchSearch && matchStatus && matchType;
  }), [activities, search, statusFilter, typeFilter]);

  const completed = activities.filter(a => a.status === 'completed');
  const pending = activities.filter(a => a.status === 'pending');
  const inProg = activities.filter(a => a.status === 'in-progress');
  const totalPts = completed.reduce((sum, a) => sum + (a.points ?? 0), 0);
  const pct = activities.length > 0 ? Math.round((completed.length / activities.length) * 100) : 0;

  const categoryBreakdown = useMemo(() => {
    const cats: Record<string, number> = {};
    activities.forEach(a => { cats[a.category ?? a.type] = (cats[a.category ?? a.type] ?? 0) + 1; });
    return Object.entries(cats).map(([name, count]) => ({ name, count }));
  }, [activities]);

  const markComplete = async (id: string) => {
    setCompletingId(id);
    try {
      await activityService.completeActivity(id);
      toast.success('Activity completed!', 'Your activity has been marked as completed.');
      refetchAct();
      refetchSummary();
      refetchAch();
    } catch (err: unknown) {
      toast.error('Cannot complete', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setCompletingId(null);
    }
  };

  const exportCSV = () => {
    const escapeCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = [
      ['Title', 'Type', 'Category', 'Status', 'Date', 'Duration (min)', 'Points'],
      ...filtered.map(a => [a.title, a.type, a.category ?? '', a.status, a.date, a.duration ?? '', a.points ?? '']),
    ];
    const csv = rows.map(r => r.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `my-activities-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success('Exported', 'Your activities have been exported as CSV.');
  };

  const weeklyData = summary?.weekly_data ?? [];
  const monthlyData = summary?.monthly_data ?? [];

  if (loadAct) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Activities</h1></div>
        <LoadingSkeleton rows={5} />
      </div>
    );
  }
  if (errAct) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Activities</h1></div>
        <ApiErrorState error={errAct} onRetry={refetchAct} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="page-header mb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">My Activities</h1>
          <p className="page-subtitle">Track your wellbeing activity history, points, and earned milestones</p>
        </div>
        <button onClick={exportCSV} className="btn-secondary btn-sm rounded-full self-start sm:self-auto">
          <Download size={15} /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Activities', value: activities.length, icon: ActivityIcon, color: 'text-aubergine' },
          { label: 'Completed', value: completed.length, icon: CheckCircle2, color: 'text-success' },
          { label: 'Pending', value: pending.length, icon: Clock, color: 'text-marigold-700' },
          { label: 'Points Earned', value: totalPts, icon: TrendingUp, color: 'text-aubergine' },
        ].map(s => (
          <div key={s.label} className="card p-5 bg-white">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-ui text-secondary-text uppercase tracking-wider font-semibold">{s.label}</p>
                <p className={`text-2xl sm:text-3xl font-ui font-extrabold mt-1.5 ${s.color}`}>{s.value}</p>
              </div>
              <div className="p-2.5 bg-lavender rounded-xl text-aubergine">
                <s.icon size={17} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-6 bg-white">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-ui font-bold text-aubergine">Overall Completion</h2>
          <span className="text-sm font-ui font-extrabold text-aubergine">{pct}%</span>
        </div>
        <ProgressBar value={pct} size="lg" color="primary" />
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[
            { label: 'Completed', value: completed.length, color: 'text-success bg-success/10' },
            { label: 'In Progress', value: inProg.length, color: 'text-aubergine bg-lavender' },
            { label: 'Pending', value: pending.length, color: 'text-marigold-800 bg-marigold-100' },
          ].map(item => (
            <div key={item.label} className={`text-center p-3 rounded-xl ${item.color}`}>
              <p className="text-xl font-ui font-bold">{item.value}</p>
              <p className="text-xs font-ui mt-0.5 font-semibold">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <ChartCard
          title={`Activity Trend (${chartView === 'weekly' ? 'Weekly' : 'Monthly'})`}
          action={
            <div className="flex gap-1 p-0.5 bg-lavender-light rounded-xl border border-lavender">
              {(['weekly', 'monthly'] as const).map(v => (
                <button
                  key={v}
                  onClick={() => setChartView(v)}
                  className={`px-3 py-1 text-xs font-ui rounded-lg font-semibold transition-all ${
                    chartView === v ? 'bg-aubergine text-white shadow-sm' : 'text-secondary-text'
                  }`}
                >
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          }
        >
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={chartView === 'weekly' ? weeklyData : monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DDE3E8" vertical={false} />
              <XAxis dataKey={chartView === 'weekly' ? 'week' : 'month'} tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="completed" fill="#3A0F34" name="Completed" radius={[6, 6, 0, 0]} />
              <Bar dataKey="pending" fill="#EAAA00" name="Pending" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Activity by Category">
          <div className="space-y-3.5 mt-1">
            {categoryBreakdown.length === 0 ? (
              <p className="text-xs text-secondary-text py-10 text-center">No activity categories recorded yet.</p>
            ) : (
              categoryBreakdown.map(cat => {
                const p = activities.length > 0 ? Math.round((cat.count / activities.length) * 100) : 0;
                return (
                  <div key={cat.name}>
                    <div className="flex items-center justify-between text-xs font-ui mb-1">
                      <span className="text-secondary-text capitalize">{cat.name}</span>
                      <span className="font-bold text-aubergine">{cat.count}</span>
                    </div>
                    <ProgressBar value={p} size="sm" color="primary" />
                  </div>
                );
              })
            )}
          </div>
        </ChartCard>
      </div>

      {/* Achievements */}
      {!loadAch && achievements.length > 0 && (
        <div className="card p-6 bg-white">
          <h2 className="text-base font-ui font-bold text-aubergine mb-4">Achievements &amp; Badges</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            {achievements.map(ach => (
              <div
                key={ach.id}
                className={`p-4 rounded-2xl border text-center transition-all ${
                  ach.isEarned
                    ? 'border-marigold bg-marigold-50/70 shadow-sm'
                    : 'border-ice-silver bg-ivory opacity-55'
                }`}
              >
                <span className="text-2xl block mb-1.5">{ach.icon}</span>
                <p className="text-xs font-ui font-bold text-aubergine">{ach.title}</p>
                <p className="text-[11px] text-secondary-text mt-0.5">{ach.description}</p>
                {ach.isEarned && ach.earnedAt && (
                  <p className="text-[10px] font-ui text-marigold-800 mt-1.5 font-semibold">
                    {format(new Date(ach.earnedAt), 'MMM d')}
                  </p>
                )}
                {!ach.isEarned && <span className="text-[10px] font-ui text-secondary-text">Locked</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity History */}
      <div>
        <div className="flex flex-col md:flex-row gap-3 mb-4 items-start md:items-center justify-between">
          <h2 className="text-lg font-heading font-bold text-aubergine">Activity History</h2>
          <div className="flex flex-wrap gap-2 w-full md:w-auto">
            <SearchBar value={search} onChange={setSearch} placeholder="Search activities…" className="w-full sm:w-56" />
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as ActivityStatus | 'all')}
              className="form-input w-36 text-xs"
            >
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select
              value={typeFilter}
              onChange={e => setTypeFilter(e.target.value as ActivityType | 'all')}
              className="form-input w-40 text-xs"
            >
              <option value="all">All Types</option>
              {(Object.entries(typeLabels) as [ActivityType, string][]).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="card bg-white">
            <EmptyState
              icon={<ActivityIcon size={28} />}
              title="No activities found"
              description="Complete wellbeing activities to see them here"
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map(activity => (
              <div key={activity.id} className="card-hover p-4 bg-white flex flex-col sm:flex-row sm:items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${typeColor[activity.type]}`}>
                  <ActivityIcon size={17} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <p className="text-sm font-ui font-bold text-aubergine">{activity.title}</p>
                    <span className={`text-[10px] font-ui px-2 py-0.5 rounded-full font-semibold ${typeColor[activity.type]}`}>
                      {typeLabels[activity.type]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs font-ui text-secondary-text">
                    <span>{format(parseISO(activity.date), 'MMM d, yyyy')}</span>
                    {activity.duration && <span>{activity.duration} min</span>}
                    {activity.points && <span className="text-marigold-700 font-semibold">+{activity.points} pts</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={activity.status} size="sm" />
                  {(activity.status === 'pending' || activity.status === 'in-progress') && activity.isSelfReported !== false && (
                    <button
                      onClick={() => markComplete(activity.id)}
                      disabled={completingId === activity.id}
                      className="btn-sm btn-secondary rounded-xl"
                    >
                      <CheckCircle2 size={13} />
                      {completingId === activity.id ? '…' : 'Complete'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
