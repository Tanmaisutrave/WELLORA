import React, { useState } from 'react';
import { CheckCircle, XCircle, Video, MessageSquare, Users } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SearchBar } from '../../components/common/SearchBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiErrorMessage } from '../../services/apiClient';

const typeIcon: Record<string, React.ReactNode> = {
  'face-to-face': <Users size={15} />, chat: <MessageSquare size={15} />, live: <Video size={15} />,
};

export const Sessions: React.FC = () => {
  const [tab, setTab] = useState<'all' | 'pending' | 'confirmed' | 'completed'>('all');
  const [search, setSearch] = useState('');

  const { data, isLoading, error, refetch } = useApi(
    () => counsellorService.getSessions({ page: 1, page_size: 100 }), []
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
    } catch (err: unknown) {
      toast.error('Failed', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  if (isLoading) return (
    <div>
      <div className="page-header"><h1 className="page-title">Session Management</h1></div>
      <LoadingSkeleton rows={5} />
    </div>
  );
  if (error) return (
    <div>
      <div className="page-header"><h1 className="page-title">Session Management</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Session Management</h1>
        <p className="page-subtitle">Review and manage student appointment requests and sessions</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'All Sessions', value: sessions.length,                                              color: 'text-primary' },
          { label: 'Pending',      value: sessions.filter(s => s.status === 'pending').length,          color: 'text-warning' },
          { label: 'Confirmed',    value: sessions.filter(s => s.status === 'confirmed').length,        color: 'text-primary' },
          { label: 'Completed',    value: sessions.filter(s => s.status === 'completed').length,        color: 'text-success' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className={`text-2xl font-heading font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-secondary-text mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-5">
        <div className="flex gap-1 p-1 bg-white border border-border rounded-lg">
          {(['all','pending','confirmed','completed'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-3 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${tab === t ? 'bg-primary text-white' : 'text-secondary-text hover:bg-ivory'}`}>
              {t}
            </button>
          ))}
        </div>
        <SearchBar value={search} onChange={setSearch} placeholder="Search by student…" className="max-w-xs" />
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="card p-10 text-center text-secondary-text">No sessions found</div>
        ) : filtered.map(session => (
          <div key={session.id as string} className="card p-5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {(session.student_name as string).split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <h4 className="font-semibold text-main-text">{session.student_name as string}</h4>
                  <StatusBadge status={session.status as string} size="sm" />
                  <div className="flex items-center gap-1 text-xs text-secondary-text">
                    {typeIcon[session.type as string]}
                    <span className="capitalize">{(session.type as string).replace('-', ' ')}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 text-xs text-secondary-text">
                  <span>{format(parseISO(session.date as string), 'EEE, MMM d, yyyy')}</span>
                  <span>{session.time as string} · {session.duration as number} min</span>
                  {Boolean(session.location) && <span>{String(session.location)}</span>}
                </div>
              </div>
              <div className="flex gap-2">
                {session.status === 'pending' && (
                  <>
                    <button className="btn-primary btn-sm"
                      onClick={() => updateStatus(session.id as string, 'confirmed', `Session with ${session.student_name} confirmed.`)}>
                      <CheckCircle size={13} />Accept
                    </button>
                    <button className="btn-sm border border-error text-error hover:bg-error hover:text-white btn"
                      onClick={() => updateStatus(session.id as string, 'cancelled', `Session with ${session.student_name} declined.`)}>
                      <XCircle size={13} />Decline
                    </button>
                  </>
                )}
                {session.status === 'confirmed' && (
                  <button className="btn-secondary btn-sm"
                    onClick={() => updateStatus(session.id as string, 'completed', `Session with ${session.student_name} completed.`)}>
                    <CheckCircle size={13} />Mark Complete
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
