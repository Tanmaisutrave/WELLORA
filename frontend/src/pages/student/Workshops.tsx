import React, { useState } from 'react';
import { Calendar, Clock, Users, MapPin, CheckCircle2, GraduationCap } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SearchBar } from '../../components/common/SearchBar';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { toast } from '../../store/toastStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { workshopService } from '../../services/workshopService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Workshop, WorkshopCategory } from '../../types';

const categoryLabels: Record<WorkshopCategory | 'all', string> = {
  all: 'All', 'stress-management': 'Stress', mindfulness: 'Mindfulness', resilience: 'Resilience',
  anxiety: 'Anxiety', relationships: 'Relationships', 'career-wellness': 'Career',
  sleep: 'Sleep', nutrition: 'Nutrition', fitness: 'Fitness',
};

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
    const matchCat = category === 'all' || w.category === category;
    const matchTab = tab === 'all' || (tab === 'upcoming' ? w.status === 'upcoming' : w.status === 'completed');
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
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      toast.error('Action failed', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setPendingRegs(p => ({ ...p, [w.id]: false }));
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Workshops &amp; Programs</h1></div>
        <LoadingSkeleton rows={4} />
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Workshops &amp; Programs</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  const registeredCount = workshops.filter(w => w.registrationStatus === 'registered').length;

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title">Workshops &amp; Programs</h1>
        <p className="page-subtitle">Facilitated campus and online sessions on mental health and resilience</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Workshops', value: workshops.length, tone: 'text-aubergine' },
          { label: 'Upcoming', value: workshops.filter(w => w.status === 'upcoming').length, tone: 'text-marigold-700' },
          { label: 'Registered', value: registeredCount, tone: 'text-aubergine' },
          { label: 'Completed', value: workshops.filter(w => w.status === 'completed').length, tone: 'text-success' },
        ].map(s => (
          <div key={s.label} className="card p-5 bg-white text-center">
            <p className={`text-2xl sm:text-3xl font-ui font-extrabold ${s.tone}`}>{s.value}</p>
            <p className="text-xs font-ui text-secondary-text mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-1 p-1 bg-white border border-ice-silver rounded-xl">
          {(['upcoming', 'completed', 'all'] as const).map(t => (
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
        <SearchBar value={search} onChange={setSearch} placeholder="Search workshops…" className="w-full sm:w-72" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(categoryLabels) as Array<WorkshopCategory | 'all'>).map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-ui font-semibold rounded-full border transition-all ${
              category === cat
                ? 'bg-aubergine text-white border-aubergine shadow-sm'
                : 'bg-white border-ice-silver text-secondary-text hover:text-aubergine hover:bg-lavender-light'
            }`}
          >
            {categoryLabels[cat]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="card p-12 text-center bg-white">
          <GraduationCap size={32} className="text-aubergine/40 mx-auto mb-3" />
          <p className="font-heading text-lg font-bold text-aubergine">No workshops found</p>
          <p className="text-sm text-secondary-text mt-1">Try adjusting your filters</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {filtered.map(ws => {
            const isRegistered = ws.registrationStatus === 'registered' || ws.registrationStatus === 'waitlisted';
            const spotsLeft = ws.capacity - ws.registered;
            const isFull = spotsLeft <= 0;
            const isPending = pendingRegs[ws.id];

            return (
              <TiltCard key={ws.id} className="card p-6 bg-white h-full flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <StatusBadge status={ws.status} size="sm" />
                    <span className="px-2.5 py-0.5 rounded-full bg-lavender-light text-aubergine text-[11px] font-ui font-medium capitalize">
                      {ws.mode}
                    </span>
                    {isRegistered && (
                      <span className="badge bg-success/12 text-success">
                        {ws.registrationStatus === 'waitlisted' ? 'Waitlisted' : 'Registered'}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-heading font-bold text-aubergine mb-2">{ws.title}</h2>
                  <p className="text-sm text-secondary-text mb-5 leading-relaxed">{ws.description}</p>
                </div>

                <div>
                  <div className="grid grid-cols-2 gap-2.5 text-xs font-ui text-secondary-text mb-4">
                    <span className="flex items-center gap-1.5">
                      <Calendar size={13} className="text-mocha" /> {format(parseISO(ws.date), 'EEE, MMM d')}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Clock size={13} className="text-mocha" /> {ws.time} · {ws.duration} min
                    </span>
                    <span className="flex items-center gap-1.5">
                      <MapPin size={13} className="text-mocha flex-shrink-0" /> {ws.location}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Users size={13} className="text-mocha" />
                      {ws.status === 'upcoming' ? `${Math.max(0, spotsLeft)} spots left` : `${ws.registered} attended`}
                    </span>
                  </div>

                  <ProgressBar
                    value={ws.registered}
                    max={ws.capacity}
                    size="sm"
                    color="warning"
                    className="mb-3"
                  />

                  <p className="text-xs text-secondary-text mb-4">
                    Facilitator: <span className="font-ui font-semibold text-aubergine">{ws.facilitator}</span>
                  </p>

                  {ws.status === 'upcoming' ? (
                    <button
                      onClick={() => handleRegister(ws)}
                      disabled={isPending || (isFull && !isRegistered)}
                      className={`w-full btn-sm rounded-xl ${
                        isRegistered ? 'btn-secondary' : isFull ? 'btn-ghost cursor-not-allowed opacity-60' : 'btn-marigold'
                      }`}
                    >
                      {isPending ? 'Processing…' : isRegistered ? (
                        <><CheckCircle2 size={14} /> Registered – Cancel</>
                      ) : isFull ? 'Workshop Full' : (
                        <><GraduationCap size={14} /> Register Now</>
                      )}
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 text-xs font-ui font-semibold text-success">
                      <CheckCircle2 size={15} /> <span>Workshop completed</span>
                    </div>
                  )}
                </div>
              </TiltCard>
            );
          })}
        </div>
      )}
    </div>
  );
};
