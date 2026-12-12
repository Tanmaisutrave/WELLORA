import React, { useState, useMemo } from 'react';
import { Activity as ActivityIcon, CheckCircle, Clock, TrendingUp, Download } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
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
import { format, parseISO } from 'date-fns';
import type { ActivityStatus, ActivityType, Achievement, Activity } from '../../types';

const typeLabels: Record<ActivityType, string> = {
  appointment: 'Counselling', workshop: 'Workshop', training: 'Training',
  'self-help': 'Self-Help', assessment: 'Assessment', 'chat-session': 'Chat',
};
const typeColor: Record<ActivityType, string> = {
  appointment: 'bg-primary/10 text-primary', workshop: 'bg-teal/10 text-teal',
  training: 'bg-warning/10 text-warning', 'self-help': 'bg-success/10 text-success',
  assessment: 'bg-error/10 text-error', 'chat-session': 'bg-primary/10 text-primary',
};

export const MyActivities: React.FC = () => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ActivityStatus | 'all'>('all');
  const [typeFilter, setTypeFilter]     = useState<ActivityType | 'all'>('all');
  const [chartView, setChartView]       = useState<'weekly' | 'monthly'>('weekly');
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
    const matchType   = typeFilter === 'all' || a.type === typeFilter;
    return matchSearch && matchStatus && matchType;
  }), [activities, search, statusFilter, typeFilter]);

  const completed = activities.filter(a => a.status === 'completed');
  const pending   = activities.filter(a => a.status === 'pending');
  const inProg    = activities.filter(a => a.status === 'in-progress');
  const totalPts  = completed.reduce((sum, a) => sum + (a.points ?? 0), 0);
  const pct       = activities.length > 0 ? Math.round((completed.length / activities.length) * 100) : 0;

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
      refetchAct(); refetchSummary(); refetchAch();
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

  if (loadAct) return (
    <div>
      <div className="page-header"><h1 className="page-title">My Activities</h1></div>
      <LoadingSkeleton rows={5} />
    </div>
  );
  if (errAct) return (
    <div>
      <div className="page-header"><h1 className="page-title">My Activities</h1></div>
      <ApiErrorState error={errAct} onRetry={refetchAct} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">My Activities</h1>
            <p className="page-subtitle">Track your complete wellbeing activity history and progress</p>
          </div>
          <button onClick={exportCSV} className="btn-secondary btn-sm"><Download size={15} />Export CSV</button>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Activities', value: activities.length, icon: ActivityIcon, color: 'text-primary' },
          { label: 'Completed',         value: completed.length,  icon: CheckCircle, color: 'text-success' },
          { label: 'Pending',           value: pending.length,    icon: Clock,       color: 'text-warning' },
          { label: 'Points Earned',     value: totalPts,          icon: TrendingUp,  color: 'text-primary' },
        ].map(s => (
          <div key={s.label} className="card p-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-secondary-text uppercase tracking-wide font-semibold">{s.label}</p>
                <p className={`text-2xl font-heading font-bold mt-1 ${s.color}`}>{s.value}</p>
              </div>
              <div className="p-2 bg-mint rounded-lg"><s.icon size={16} className="text-primary" /></div>
            </div>
          </div>
        ))}
      </div>

      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-heading font-semibold text-main-text">Overall Completion</h3>
          <span className="text-sm font-bold text-primary">{pct}%</span>
        </div>
        <ProgressBar value={pct} size="lg" color="primary" />
        <div className="grid grid-cols-3 gap-3 mt-4">
          {[
            { label: 'Completed',   value: completed.length, color: 'text-success bg-success/10' },
            { label: 'In Progress', value: inProg.length,    color: 'text-primary bg-primary/10' },
            { label: 'Pending',     value: pending.length,   color: 'text-warning bg-warning/10' },
          ].map(item => (
            <div key={item.label} className={`text-center p-2.5 rounded-lg ${item.color}`}>
              <p className="text-lg font-heading font-bold">{item.value}</p>
              <p className="text-xs mt-0.5 font-medium">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-5 mb-6">
        <ChartCard title={`Activity Trend (${chartView === 'weekly' ? 'Weekly' : 'Monthly'})`}
          action={
            <div className="flex gap-1 p-0.5 bg-ivory rounded-md border border-border">
              {(['weekly','monthly'] as const).map(v => (
                <button key={v} onClick={() => setChartView(v)}
                  className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${chartView === v ? 'bg-primary text-white' : 'text-secondary-text'}`}>
                  {v.charAt(0).toUpperCase() + v.slice(1)}
                </button>
              ))}
            </div>
          }>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartView === 'weekly' ? weeklyData : monthlyData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
              <XAxis dataKey={chartView === 'weekly' ? 'week' : 'month'} tick={{ fontSize: 10, fill: '#758078' }} />
              <YAxis tick={{ fontSize: 10, fill: '#758078' }} />
              <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="completed" fill="#5C9B78" name="Completed" radius={[3,3,0,0]} />
              <Bar dataKey="pending"   fill="#E8A44A" name="Pending"   radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Activity by Category">
          <div className="space-y-3 mt-1">
            {categoryBreakdown.map(cat => {
              const p = activities.length > 0 ? Math.round((cat.count / activities.length) * 100) : 0;
              return (
                <div key={cat.name}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-secondary-text">{cat.name}</span>
                    <span className="font-medium text-main-text">{cat.count}</span>
                  </div>
                  <ProgressBar value={p} size="sm" color="primary" />
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      {/* Achievements */}
      {!loadAch && achievements.length > 0 && (
        <div className="card p-5 mb-6">
          <h3 className="font-heading font-semibold text-main-text mb-4">Achievements & Badges</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {achievements.map(ach => (
              <div key={ach.id} className={`p-3 rounded-lg border text-center transition-all ${ach.isEarned ? 'border-warning/40 bg-warning/5' : 'border-border bg-ivory opacity-50'}`}>
                <span className="text-2xl block mb-1.5">{ach.icon}</span>
                <p className="text-xs font-semibold text-main-text">{ach.title}</p>
                <p className="text-[10px] text-secondary-text mt-0.5">{ach.description}</p>
                {ach.isEarned && ach.earnedAt && (
                  <p className="text-[10px] text-warning mt-1 font-medium">{format(new Date(ach.earnedAt), 'MMM d')}</p>
                )}
                {!ach.isEarned && <span className="text-[10px] text-secondary-text">Locked</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity list */}
      <div>
        <div className="flex flex-col md:flex-row gap-3 mb-4">
          <h3 className="font-heading font-semibold text-main-text">Activity History</h3>
          <div className="flex flex-wrap gap-2 ml-auto">
            <SearchBar value={search} onChange={setSearch} placeholder="Search activities…" className="w-56" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as ActivityStatus | 'all')} className="form-input w-36 text-sm">
              <option value="all">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="in-progress">In Progress</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as ActivityType | 'all')} className="form-input w-40 text-sm">
              <option value="all">All Types</option>
              {(Object.entries(typeLabels) as [ActivityType, string][]).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState icon={<ActivityIcon size={28} />} title="No activities found" description="Complete wellbeing activities to see them here" />
        ) : (
          <div className="space-y-2">
            {filtered.map(activity => (
              <div key={activity.id} className="card p-4 flex flex-col sm:flex-row sm:items-center gap-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${typeColor[activity.type]}`}>
                  <ActivityIcon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <p className="text-sm font-semibold text-main-text">{activity.title}</p>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${typeColor[activity.type]}`}>
                      {typeLabels[activity.type]}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-secondary-text">
                    <span>{format(parseISO(activity.date), 'MMM d, yyyy')}</span>
                    {activity.duration && <span>{activity.duration} min</span>}
                    {activity.points && <span className="text-warning font-medium">+{activity.points} pts</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={activity.status} size="sm" />
                  {(activity.status === 'pending' || activity.status === 'in-progress') && activity.isSelfReported !== false && (
                    <button onClick={() => markComplete(activity.id)} disabled={completingId === activity.id}
                      className="btn-sm btn-secondary">
                      <CheckCircle size={13} />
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
