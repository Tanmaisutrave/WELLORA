import React, { useState } from 'react';
import { Download, Activity, Users, CheckCircle, Clock, AlertCircle, Filter } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, LineChart, Line } from 'recharts';
import { SearchBar } from '../../components/common/SearchBar';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ChartCard } from '../../components/common/ChartCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { activityService } from '../../services/activityService';
import { format, parseISO } from 'date-fns';

export const ActivityMonitoring: React.FC = () => {
  const [search, setSearch]           = useState('');
  const [categoryFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter]= useState('all');
  const [dateFrom, setDateFrom]        = useState('');
  const [dateTo, setDateTo]            = useState('');
  const [chartView, setChartView]      = useState<'weekly' | 'monthly'>('weekly');

  const statsParams: Record<string, string> = {};
  if (dateFrom) statsParams.date_from = dateFrom;
  if (dateTo)   statsParams.date_to   = dateTo;
  if (categoryFilter !== 'all') statsParams.category = categoryFilter;

  const { data: stats, isLoading: loadStats, error: errStats, refetch: refetchStats } = useApi(
    () => activityService.getAdminStats(statsParams),
    [dateFrom, dateTo, categoryFilter]
  );

  const listParams: Record<string, string | number> = { page_size: 20 };
  if (statusFilter !== 'all') listParams.activity_status = statusFilter;
  if (categoryFilter !== 'all') listParams.category = categoryFilter;
  if (dateFrom) listParams.date_from = dateFrom;
  if (dateTo)   listParams.date_to   = dateTo;

  const { data: listData, isLoading: loadList, error: errList, refetch: refetchList } = useApi(
    () => activityService.getAdminList(listParams),
    [statusFilter, categoryFilter, dateFrom, dateTo]
  );

  const activities: Record<string, unknown>[] = listData?.items ?? [];
  const weeklyTrend  = stats?.weekly_trend ?? [];
  const monthlyTrend = stats?.monthly_trend ?? [];
  const byCategory   = stats?.by_category ?? [];

  const exportCSV = async () => {
    try {
      const blob = await activityService.exportCsv(statsParams);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url; link.download = `wellora-activity-report-${format(new Date(), 'yyyy-MM-dd')}.csv`; link.click();
      toast.success('Exported', `Activity records exported as CSV.`);
    } catch { toast.error('Export failed', 'Please try again.'); }
  };

  const clearFilters = () => { setSearch(''); setCatFilter('all'); setStatusFilter('all'); setDateFrom(''); setDateTo(''); };

  return (
    <div>
      <div className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">Activity Tracking & Monitoring</h1>
            <p className="page-subtitle">University-wide student engagement and activity analytics</p>
          </div>
          <button onClick={exportCSV} className="btn-secondary btn-sm"><Download size={15} />Export CSV</button>
        </div>
      </div>

      <div className="bg-primary/5 border border-primary/15 rounded-lg p-3 mb-6 flex items-start gap-2">
        <AlertCircle size={15} className="text-primary flex-shrink-0 mt-0.5" />
        <p className="text-xs text-secondary-text">
          <strong className="text-primary">Privacy:</strong> This dashboard shows aggregated engagement analytics only. Counselling session content, clinical notes, and identifiable health information are not accessible here.
        </p>
      </div>

      {loadStats ? <LoadingSkeleton rows={3} /> : errStats ? <ApiErrorState error={errStats} onRetry={refetchStats} /> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: 'Total Activities',  value: stats?.total_activities ?? 0,  color: 'text-primary',   icon: Activity },
              { label: 'Participants',      value: stats?.total_participation ?? 0,color: 'text-primary',   icon: Users },
              { label: 'Completion Rate',   value: `${stats?.completion_rate ?? 0}%`, color: 'text-success', icon: CheckCircle },
              { label: 'Categories',        value: (byCategory as unknown[]).length, color: 'text-warning', icon: Clock },
            ].map(s => (
              <div key={s.label} className="card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-secondary-text uppercase tracking-wide font-semibold">{s.label}</p>
                    <p className={`text-xl font-heading font-bold mt-1 ${s.color}`}>{s.value}</p>
                  </div>
                  <div className="p-2 bg-mint rounded-lg"><s.icon size={15} className="text-primary" /></div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid lg:grid-cols-2 gap-5 mb-6">
            <ChartCard title={`Engagement Trend (${chartView})`}
              action={
                <div className="flex gap-1 p-0.5 bg-ivory rounded border border-border">
                  {(['weekly','monthly'] as const).map(v => (
                    <button key={v} onClick={() => setChartView(v)}
                      className={`px-2.5 py-1 text-xs rounded font-medium transition-colors ${chartView === v ? 'bg-primary text-white' : 'text-secondary-text'}`}>
                      {v.charAt(0).toUpperCase() + v.slice(1)}
                    </button>
                  ))}
                </div>
              }>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={chartView === 'weekly' ? weeklyTrend : monthlyTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                  <XAxis dataKey={chartView === 'weekly' ? 'week' : 'month'} tick={{ fontSize: 10, fill: '#758078' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#758078' }} />
                  <Tooltip /><Legend wrapperStyle={{ fontSize: 11 }} />
                  {chartView === 'weekly' ? (
                    <>
                      <Line type="monotone" dataKey="activities" stroke="#5C9B78" strokeWidth={2} name="Activities" dot={false} />
                      <Line type="monotone" dataKey="students"   stroke="#173D35" strokeWidth={2} name="Active Students" dot={false} />
                    </>
                  ) : (
                    <>
                      <Line type="monotone" dataKey="completed" stroke="#5C9B78" strokeWidth={2} name="Completed" dot={false} />
                      <Line type="monotone" dataKey="pending"   stroke="#E8A44A" strokeWidth={2} name="Pending"   dot={false} />
                    </>
                  )}
                </LineChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Activity by Category">
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={byCategory} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
                  <XAxis type="number" tick={{ fontSize: 10, fill: '#758078' }} />
                  <YAxis dataKey="category" type="category" tick={{ fontSize: 10, fill: '#758078' }} width={80} />
                  <Tooltip />
                  <Bar dataKey="completed" fill="#5C9B78" name="Completed" stackId="a" radius={[0,2,2,0]} />
                  <Bar dataKey="pending"   fill="#E8A44A" name="Pending"   stackId="a" radius={[0,2,2,0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </>
      )}

      <div className="flex flex-wrap gap-3 mb-4">
        <SearchBar value={search} onChange={setSearch} placeholder="Search activities…" className="w-64" />
        <select value={categoryFilter} onChange={e => setCatFilter(e.target.value)} className="form-input w-40 text-sm">
          <option value="all">All Types</option>
          <option value="Counselling">Counselling</option>
          <option value="Workshop">Workshop</option>
          <option value="Training">Training</option>
          <option value="Self-Help">Self-Help</option>
          <option value="Assessment">Assessment</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="form-input w-36 text-sm">
          <option value="all">All Status</option>
          <option value="completed">Completed</option>
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
        </select>
        <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="form-input w-36 text-sm" />
        <input type="date" value={dateTo}   onChange={e => setDateTo(e.target.value)}   className="form-input w-36 text-sm" />
        {(search || categoryFilter !== 'all' || statusFilter !== 'all' || dateFrom || dateTo) && (
          <button onClick={clearFilters} className="btn-ghost btn-sm text-secondary-text">
            <Filter size={13} />Clear
          </button>
        )}
      </div>

      {loadList ? <LoadingSkeleton rows={5} /> : errList ? <ApiErrorState error={errList} onRetry={refetchList} /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr><th>Student</th><th>Activity</th><th>Type</th><th>Date</th><th>Duration</th><th>Status</th></tr>
              </thead>
              <tbody>
                {activities
                  .filter(a => !search || (a.title as string).toLowerCase().includes(search.toLowerCase()))
                  .map(activity => (
                  <tr key={activity.id as string}>
                    <td>
                      <span className="text-sm font-medium text-main-text">Student #{activity.student_id as string}</span>
                    </td>
                    <td>
                      <p className="text-sm text-main-text">{activity.title as string}</p>
                      <p className="text-xs text-secondary-text">{activity.category as string}</p>
                    </td>
                    <td>
                      <span className="text-xs bg-mint text-primary px-1.5 py-0.5 rounded font-medium capitalize">
                        {(activity.type as string).replace('-', ' ')}
                      </span>
                    </td>
                    <td className="text-sm text-secondary-text">{format(parseISO(activity.date as string), 'MMM d, yyyy')}</td>
                    <td className="text-sm text-secondary-text">{activity.duration ? `${activity.duration as number} min` : '—'}</td>
                    <td><StatusBadge status={activity.status as string} size="sm" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {listData?.total > 20 && (
            <div className="px-4 py-3 border-t border-border text-xs text-secondary-text">
              Showing 20 of {listData.total} records. Export CSV for full data.
            </div>
          )}
        </div>
      )}
    </div>
  );
};
