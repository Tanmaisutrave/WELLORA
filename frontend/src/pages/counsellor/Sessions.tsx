import React, { useState } from 'react';
import { CheckCircle2, XCircle, Video, MessageSquare, Users, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SearchBar } from '../../components/common/SearchBar';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { toast } from '../../store/toastStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiErrorMessage } from '../../services/apiClient';

const typeIcon: Record<string, React.ReactNode> = {
  'face-to-face': <Users size={16} />,
  chat: <MessageSquare size={16} />,
  live: <Video size={16} />,
};

export const Sessions: React.FC = () => {
  const [tab, setTab] = useState<'all' | 'pending' | 'confirmed' | 'completed'>('all');
  const [search, setSearch] = useState('');

  const { data, isLoading, error, refetch } = useApi(
    () => counsellorService.getSessions({ page: 1, page_size: 100 }),
    []
  );

  const sessions: Record<string, unknown>[] = data?.items ?? [];

  const filtered = sessions.filter((s: Record<string, unknown>) => {
    const matchSearch = !search || (s.student_name as string).toLowerCase().includes(search.toLowerCase());
    const matchTab = tab === 'all' || s.status === tab;
    return matchSearch && matchTab;
  });

  const updateStatus = async (id: string, status: string, msg: string) => {
    try {
      await appointmentService.updateStatus(id, status);
      toast.success('Updated', msg);
      refetch();
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      toast.error('Failed', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Session Management</h1></div>
        <LoadingSkeleton rows={5} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Session Management</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title">Session Management</h1>
        <p className="page-subtitle">Review, confirm, and complete student counselling appointments</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'All Sessions', value: sessions.length, color: 'text-aubergine' },
          { label: 'Pending', value: sessions.filter(s => s.status === 'pending').length, color: 'text-marigold-700' },
          { label: 'Confirmed', value: sessions.filter(s => s.status === 'confirmed').length, color: 'text-aubergine' },
          { label: 'Completed', value: sessions.filter(s => s.status === 'completed').length, color: 'text-success' },
        ].map(s => (
          <TiltCard key={s.label} maxTilt={4} className="card p-5 bg-white text-center">
            <p className={`text-2xl sm:text-3xl font-heading font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs font-ui text-secondary-text mt-1">{s.label}</p>
          </TiltCard>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
        <div className="flex gap-1 p-1 bg-white border border-ice-silver rounded-xl">
          {(['all', 'pending', 'confirmed', 'completed'] as const).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-xs font-ui font-semibold rounded-lg capitalize transition-all ${
                tab === t ? 'bg-aubergine text-white shadow-sm' : 'text-secondary-text hover:text-aubergine'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by student…" className="w-full md:w-72" />
      </div>

      {filtered.length === 0 ? (
        <div className="card bg-white">
          <EmptyState
            icon={<Calendar size={28} />}
            title="No sessions found"
            description="No counselling appointments match your current filter."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(session => {
            const studentName = String(session.student_name ?? 'Student');
            const initials = studentName.split(' ').map((n: string) => n[0]).join('').substring(0, 2).toUpperCase();
            return (
              <div key={session.id as string} className="card-hover p-5 bg-white">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="w-11 h-11 bg-aubergine rounded-xl flex items-center justify-center text-marigold text-xs font-ui font-bold flex-shrink-0">
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <h2 className="text-base font-heading font-bold text-aubergine">{studentName}</h2>
                      <StatusBadge status={session.status as string} size="sm" />
                      <span className="inline-flex items-center gap-1 text-xs font-ui text-mocha bg-mocha-soft px-2.5 py-0.5 rounded-full capitalize font-medium">
                        {typeIcon[session.type as string]}
                        {(session.type as string).replace('-', ' ')}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-ui text-secondary-text">
                      <span>{format(parseISO(session.date as string), 'EEE, MMM d, yyyy')}</span>
                      <span>{session.time as string} · {session.duration as number} min</span>
                      {Boolean(session.location) && <span>{String(session.location)}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {session.status === 'pending' && (
                      <>
                        <button
                          className="btn-primary btn-sm rounded-xl"
                          onClick={() => updateStatus(session.id as string, 'confirmed', `Session with ${studentName} confirmed.`)}
                        >
                          <CheckCircle2 size={13} /> Accept
                        </button>
                        <button
                          className="btn-sm rounded-xl border border-error/40 text-error hover:bg-error hover:text-white transition-colors"
                          onClick={() => updateStatus(session.id as string, 'cancelled', `Session with ${studentName} declined.`)}
                        >
                          <XCircle size={13} /> Decline
                        </button>
                      </>
                    )}
                    {session.status === 'confirmed' && (
                      <button
                        className="btn-marigold btn-sm rounded-xl"
                        onClick={() => updateStatus(session.id as string, 'completed', `Session with ${studentName} completed.`)}
                      >
                        <CheckCircle2 size={13} /> Mark Complete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
