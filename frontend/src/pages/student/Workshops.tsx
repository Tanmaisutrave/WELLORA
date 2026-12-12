import React, { useState } from 'react';
import { Calendar, Clock, Users, MapPin, CheckCircle, GraduationCap } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SearchBar } from '../../components/common/SearchBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { workshopService } from '../../services/workshopService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Workshop, WorkshopCategory } from '../../types';

const categoryLabels: Record<WorkshopCategory | 'all', string> = {
  all: 'All', 'stress-management': 'Stress', mindfulness: 'Mindfulness', resilience: 'Resilience',
  anxiety: 'Anxiety', relationships: 'Relationships', 'career-wellness': 'Career',
  sleep: 'Sleep', nutrition: 'Nutrition', fitness: 'Fitness',
};
const modeIcon = { 'in-person': '🏛️', online: '💻', hybrid: '🔀' };

export const Workshops: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<WorkshopCategory | 'all'>('all');
  const [tab, setTab] = useState<'upcoming' | 'completed' | 'all'>('upcoming');
  const [pendingRegs, setPendingRegs] = useState<Record<string, boolean>>({});

  const { data, isLoading, error, refetch } = useApi(
    () => workshopService.list({ page_size: 50 }),
    []
  );
  const workshops: (Workshop & { registrationStatus?: string })[] = data?.items ?? [];

  const filtered = workshops.filter(w => {
    const matchSearch = !search || w.title.toLowerCase().includes(search.toLowerCase());
    const matchCat  = category === 'all' || w.category === category;
    const matchTab  = tab === 'all' || (tab === 'upcoming' ? w.status === 'upcoming' : w.status === 'completed');
    return matchSearch && matchCat && matchTab;
  });

  const handleRegister = async (w: Workshop & { registrationStatus?: string }) => {
    const isReg = w.registrationStatus === 'registered' || w.registrationStatus === 'waitlisted';
    setPendingRegs(p => ({ ...p, [w.id]: true }));
    try {
      if (isReg) {
        await workshopService.unregister(w.id);
        toast.info('Registration cancelled', `You have unregistered from "${w.title}".`);
      } else {
        await workshopService.register(w.id);
        toast.success('Registered!', `You are registered for "${w.title}".`);
      }
      refetch();
    } catch (err: unknown) {
      toast.error('Action failed', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setPendingRegs(p => ({ ...p, [w.id]: false }));
    }
  };

  if (isLoading) return (
    <div>
      <div className="page-header"><h1 className="page-title">Workshops & Programs</h1></div>
      <LoadingSkeleton rows={4} />
    </div>
  );
  if (error) return (
    <div>
      <div className="page-header"><h1 className="page-title">Workshops & Programs</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  const registeredCount = workshops.filter(w => w.registrationStatus === 'registered').length;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Workshops & Programs</h1>
        <p className="page-subtitle">Facilitated group sessions on mental health and wellbeing</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Workshops', value: workshops.length },
          { label: 'Upcoming',  value: workshops.filter(w => w.status === 'upcoming').length,  color: 'text-warning' },
          { label: 'Registered', value: registeredCount, color: 'text-primary' },
          { label: 'Completed', value: workshops.filter(w => w.status === 'completed').length, color: 'text-success' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className={`text-2xl font-heading font-bold ${s.color ?? 'text-primary'}`}>{s.value}</p>
            <p className="text-xs text-secondary-text mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex gap-1 p-1 bg-white border border-border rounded-lg">
          {(['upcoming','completed','all'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${tab === t ? 'bg-primary text-white' : 'text-secondary-text hover:bg-ivory'}`}>
              {t}
            </button>
          ))}
        </div>
        <SearchBar value={search} onChange={setSearch} placeholder="Search workshops…" className="flex-1 max-w-xs" />
      </div>

      <div className="flex flex-wrap gap-1.5 mb-5">
        {(Object.keys(categoryLabels) as Array<WorkshopCategory | 'all'>).map(cat => (
          <button key={cat} onClick={() => setCategory(cat)}
            className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${category === cat ? 'bg-primary text-white border-primary' : 'border-border text-secondary-text hover:bg-mint'}`}>
            {categoryLabels[cat]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <GraduationCap size={32} className="text-secondary-text mx-auto mb-3" />
          <p className="font-semibold text-main-text">No workshops found</p>
          <p className="text-sm text-secondary-text mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {filtered.map(ws => {
            const isRegistered = ws.registrationStatus === 'registered' || ws.registrationStatus === 'waitlisted';
            const spotsLeft = ws.capacity - ws.registered;
            const isFull    = spotsLeft <= 0;
            const isPending = pendingRegs[ws.id];

            return (
              <div key={ws.id} className="card overflow-hidden">
                <div className="p-5">
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <StatusBadge status={ws.status} size="sm" />
                        <span className="text-xs text-secondary-text">{modeIcon[ws.mode]} {ws.mode}</span>
                        {isRegistered && (
                          <span className="badge bg-success/10 text-success text-xs">
                            {ws.registrationStatus === 'waitlisted' ? 'Waitlisted' : 'Registered'}
                          </span>
                        )}
                      </div>
                      <h4 className="font-heading font-semibold text-main-text">{ws.title}</h4>
                    </div>
                  </div>
                  <p className="text-sm text-secondary-text mb-4 leading-relaxed">{ws.description}</p>
                  <div className="grid grid-cols-2 gap-2 text-xs text-secondary-text mb-4">
                    <span className="flex items-center gap-1.5"><Calendar size={12} />{format(parseISO(ws.date), 'EEE, MMM d')}</span>
                    <span className="flex items-center gap-1.5"><Clock size={12} />{ws.time} · {ws.duration} min</span>
                    <span className="flex items-center gap-1.5"><MapPin size={12} className="flex-shrink-0" />{ws.location}</span>
                    <span className="flex items-center gap-1.5"><Users size={12} />
                      {ws.status === 'upcoming' ? `${spotsLeft} spots left` : `${ws.registered} attended`}
                    </span>
                  </div>
                  <p className="text-xs text-secondary-text mb-4">
                    Facilitator: <span className="font-medium text-main-text">{ws.facilitator}</span>
                  </p>
                  {ws.status === 'upcoming' ? (
                    <button onClick={() => handleRegister(ws)} disabled={isPending || (isFull && !isRegistered)}
                      className={`w-full btn-sm ${isRegistered ? 'btn-secondary' : isFull ? 'btn-ghost cursor-not-allowed opacity-60' : 'btn-primary'}`}>
                      {isPending ? 'Processing…' : isRegistered ? (
                        <><CheckCircle size={14} />Registered – Cancel</>
                      ) : isFull ? 'Workshop Full' : (
                        <><GraduationCap size={14} />Register Now</>
                      )}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-success">
                      <CheckCircle size={15} /><span>Workshop completed</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
