import React, { useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Video, MessageSquare, Users, CalendarDays, List } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { SearchBar } from '../../components/common/SearchBar';
import { ConfirmationDialog, Modal } from '../../components/common/Modal';
import { FormInput, FormSelect } from '../../components/forms/FormInput';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { appointmentService } from '../../services/appointmentService';
import { counsellorService, type AvailableSlotsResponse } from '../../services/counsellorService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Appointment } from '../../types';

const typeIcon = {
  'face-to-face': <Users size={18} />,
  chat: <MessageSquare size={18} />,
  live: <Video size={18} />,
};

export const Appointments: React.FC = () => {
  const [tab, setTab] = useState<'upcoming' | 'past' | 'all'>('upcoming');
  const [search, setSearch] = useState('');
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [rescheduleApt, setRescheduleApt] = useState<Appointment | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [rescheduling, setRescheduling] = useState(false);
  const [rescheduleSlotsData, setRescheduleSlotsData] = useState<AvailableSlotsResponse | null>(null);
  const [loadingRescheduleSlots, setLoadingRescheduleSlots] = useState(false);
  const [rescheduleSlotError, setRescheduleSlotError] = useState<string | null>(null);
  const [view, setView] = useState<'list' | 'calendar'>('list');

  const { data, isLoading, error, refetch } = useApi(
    () => appointmentService.list({ page_size: 100 }),
    []
  );

  const appointments = data?.items ?? [];

  const filtered = appointments.filter(a => {
    const matchSearch = !search || a.counsellorName.toLowerCase().includes(search.toLowerCase());
    if (tab === 'upcoming') return matchSearch && (a.status === 'confirmed' || a.status === 'pending' || a.status === 'rescheduled');
    if (tab === 'past') return matchSearch && (a.status === 'completed' || a.status === 'cancelled');
    return matchSearch;
  });

  const handleCancel = useCallback(async (id: string) => {
    try {
      await appointmentService.cancel(id);
      toast.success('Appointment cancelled', 'Your appointment has been cancelled.');
      refetch();
      void useNotificationStore.getState().fetchNotifications();
    } catch {
      toast.error('Failed to cancel', 'Please try again.');
    }
  }, [refetch]);

  const loadRescheduleSlots = useCallback(async (apt: Appointment, dateStr: string) => {
    if (!apt.counsellorId || !dateStr) {
      setRescheduleSlotsData(null);
      return;
    }
    setLoadingRescheduleSlots(true);
    setRescheduleSlotError(null);
    try {
      const res = await counsellorService.getAvailableSlots(apt.counsellorId, dateStr, apt.type);
      setRescheduleSlotsData(res);
      setNewTime(prev => (res.slots.some(s => s.time === prev) ? prev : res.slots[0]?.time ?? ''));
    } catch (err: unknown) {
      setRescheduleSlotsData(null);
      setRescheduleSlotError(getApiErrorMessage(err, 'Could not load available slots.'));
    } finally {
      setLoadingRescheduleSlots(false);
    }
  }, []);

  useEffect(() => {
    if (rescheduleApt && newDate) {
      loadRescheduleSlots(rescheduleApt, newDate);
    } else {
      setRescheduleSlotsData(null);
    }
  }, [rescheduleApt, newDate, loadRescheduleSlots]);

  const openReschedule = (apt: Appointment) => {
    setRescheduleApt(apt);
    setNewDate(apt.date);
    setNewTime('');
    setRescheduleSlotError(null);
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleApt || !newDate || !newTime) return;
    setRescheduling(true);
    try {
      await appointmentService.reschedule(rescheduleApt.id, { date: newDate, time: newTime });
      toast.success('Appointment rescheduled', `Moved to ${newDate} at ${newTime}.`);
      setRescheduleApt(null);
      refetch();
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'Please choose an available date and time.');
      toast.error('Reschedule failed', msg);
      await loadRescheduleSlots(rescheduleApt, newDate);
    } finally {
      setRescheduling(false);
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Appointments</h1></div>
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">My Appointments</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="page-title">My Appointments</h1>
            <p className="page-subtitle">Manage your upcoming and past counselling sessions</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1 p-1 bg-white rounded-xl border border-ice-silver">
              <button
                onClick={() => setView('list')}
                className={`p-2 rounded-lg transition-colors ${
                  view === 'list' ? 'bg-aubergine text-white' : 'text-secondary-text hover:text-aubergine'
                }`}
                aria-label="List view"
              >
                <List size={16} />
              </button>
              <button
                onClick={() => setView('calendar')}
                className={`p-2 rounded-lg transition-colors ${
                  view === 'calendar' ? 'bg-aubergine text-white' : 'text-secondary-text hover:text-aubergine'
                }`}
                aria-label="Calendar view"
              >
                <CalendarDays size={16} />
              </button>
            </div>
            <Link to="/student/face-to-face" className="btn-marigold btn-sm rounded-full">
              Book Session
            </Link>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Sessions', value: appointments.length, tone: 'text-aubergine' },
          {
            label: 'Upcoming',
            value: appointments.filter(a => a.status === 'confirmed' || a.status === 'pending' || a.status === 'rescheduled').length,
            tone: 'text-marigold-700',
          },
          { label: 'Completed', value: appointments.filter(a => a.status === 'completed').length, tone: 'text-success' },
          { label: 'Cancelled', value: appointments.filter(a => a.status === 'cancelled').length, tone: 'text-secondary-text' },
        ].map(s => (
          <div key={s.label} className="card p-5 bg-white text-center">
            <p className={`text-3xl font-ui font-extrabold ${s.tone}`}>{s.value}</p>
            <p className="text-xs font-ui font-medium text-secondary-text mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row gap-3 items-start md:items-center justify-between">
        <div className="flex gap-1 p-1 bg-white border border-ice-silver rounded-xl">
          {(['upcoming', 'past', 'all'] as const).map(t => (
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
        <SearchBar value={search} onChange={setSearch} placeholder="Search by counsellor…" className="w-full md:w-72" />
      </div>

      {filtered.length === 0 ? (
        <div className="card bg-white">
          <EmptyState
            icon={<Calendar size={28} />}
            title="No appointments found"
            description="Book a counselling appointment whenever you are ready."
            action={<Link to="/student/face-to-face" className="btn-marigold rounded-full">Book Appointment</Link>}
          />
        </div>
      ) : view === 'calendar' ? (
        <div className="space-y-4">
          {Object.entries(
            filtered.reduce<Record<string, Appointment[]>>((groups, apt) => {
              const key = apt.date;
              if (!groups[key]) groups[key] = [];
              groups[key].push(apt);
              return groups;
            }, {})
          )
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([dateKey, dayApts]) => (
              <div key={dateKey} className="card p-6 bg-white">
                <div className="flex items-center gap-2.5 pb-3.5 mb-4 border-b border-ice-silver">
                  <CalendarDays size={17} className="text-aubergine" />
                  <h2 className="text-base font-heading font-bold text-aubergine">
                    {format(parseISO(dateKey), 'EEEE, MMMM d, yyyy')}
                  </h2>
                  <span className="ml-auto text-xs font-ui font-medium text-secondary-text">
                    {dayApts.length} session{dayApts.length !== 1 ? 's' : ''}
                  </span>
                </div>
                <div className="space-y-3">
                  {dayApts.map(apt => (
                    <AppointmentCard
                      key={apt.id}
                      apt={apt}
                      onCancel={() => setCancelId(apt.id)}
                      onReschedule={() => openReschedule(apt)}
                    />
                  ))}
                </div>
              </div>
            ))}
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map(apt => (
            <AppointmentCard
              key={apt.id}
              apt={apt}
              onCancel={() => setCancelId(apt.id)}
              onReschedule={() => openReschedule(apt)}
            />
          ))}
        </div>
      )}

      <ConfirmationDialog
        isOpen={!!cancelId}
        onClose={() => setCancelId(null)}
        onConfirm={() => { if (cancelId) handleCancel(cancelId); setCancelId(null); }}
        title="Cancel Appointment"
        message="Are you sure you want to cancel this appointment? This action cannot be undone."
        confirmLabel="Yes, Cancel"
        variant="danger"
      />

      <Modal
        isOpen={!!rescheduleApt}
        onClose={() => setRescheduleApt(null)}
        title="Reschedule Appointment"
      >
        <form onSubmit={handleReschedule} className="p-6 space-y-4">
          <FormInput
            label="New Date"
            type="date"
            min={new Date().toISOString().split('T')[0]}
            value={newDate}
            onChange={e => setNewDate(e.target.value)}
            required
          />
          {loadingRescheduleSlots ? (
            <p className="text-xs text-secondary-text">Loading available slots…</p>
          ) : rescheduleSlotError ? (
            <p className="text-xs text-error">{rescheduleSlotError}</p>
          ) : rescheduleSlotsData && rescheduleSlotsData.slots.length === 0 ? (
            <p className="text-xs text-secondary-text">
              {rescheduleSlotsData.unavailable_reason || 'No available slots on this date.'}
            </p>
          ) : (
            <FormSelect
              label="New Time"
              value={newTime}
              onChange={e => setNewTime(e.target.value)}
              options={(rescheduleSlotsData?.slots ?? []).map(s => ({
                value: s.time,
                label: `${s.time} (${s.period})`,
              }))}
              placeholder="Select available time"
              required
            />
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setRescheduleApt(null)} className="btn-ghost flex-1">Cancel</button>
            <button
              type="submit"
              disabled={rescheduling || loadingRescheduleSlots || !newDate || !newTime}
              className="btn-marigold flex-1"
            >
              {rescheduling ? 'Saving…' : 'Confirm Reschedule'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

const AppointmentCard: React.FC<{ apt: Appointment; onCancel: () => void; onReschedule: () => void }> = ({
  apt, onCancel, onReschedule,
}) => {
  const canCancel = apt.status === 'confirmed' || apt.status === 'pending' || apt.status === 'rescheduled';
  const canReschedule = apt.status === 'confirmed' || apt.status === 'pending';

  return (
    <div className="card-hover p-5 bg-white">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="w-12 h-12 bg-lavender rounded-2xl flex items-center justify-center flex-shrink-0 text-aubergine">
          {typeIcon[apt.type]}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h3 className="text-base font-heading font-bold text-aubergine">{apt.counsellorName}</h3>
            <StatusBadge status={apt.status} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-ui text-secondary-text">
            <span>{format(parseISO(apt.date), 'EEEE, MMMM d, yyyy')}</span>
            <span>{apt.time} · {apt.duration} min</span>
            <span className="capitalize text-mocha font-medium">{apt.type.replace('-', ' ')}</span>
            {apt.location && <span>{apt.location}</span>}
          </div>
        </div>
        {(canReschedule || canCancel) && (
          <div className="flex gap-2">
            {canReschedule && (
              <button onClick={onReschedule} className="btn-secondary btn-sm rounded-xl">
                Reschedule
              </button>
            )}
            {canCancel && (
              <button
                onClick={onCancel}
                className="btn-sm rounded-xl border border-error/40 text-error hover:bg-error hover:text-white transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
