import React, { useState } from 'react';
import { Plus, Edit2, Archive, Users, Clock, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { Modal } from '../../components/common/Modal';
import { FormInput, FormSelect, FormTextarea } from '../../components/forms/FormInput';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { workshopService } from '../../services/workshopService';
import { trainingService } from '../../services/trainingService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Workshop, Training } from '../../types';

const emptyWsForm = {
  title: '', description: '', facilitator: '', category: 'stress-management',
  date: '2026-12-28', time: '14:00', duration_minutes: 90,
  location: 'Wellness Room, Student Centre', mode: 'in-person', capacity: 30, status: 'upcoming',
};

const emptyTrForm = {
  title: '', description: '', category: 'mental-health-literacy', instructor: '',
  duration_hours: 12, module_count: 6, level: 'beginner', capacity: 40,
  start_date: '2026-12-20', end_date: '2027-01-31', status: 'upcoming',
};

export const ServicesManagement: React.FC = () => {
  const [tab, setTab] = useState<'workshops' | 'trainings'>('workshops');
  const [wsModal, setWsModal] = useState<{ open: boolean; editId: string | null }>({ open: false, editId: null });
  const [trModal, setTrModal] = useState<{ open: boolean; editId: string | null }>({ open: false, editId: null });
  const [wsForm, setWsForm] = useState(emptyWsForm);
  const [trForm, setTrForm] = useState(emptyTrForm);
  const [saving, setSaving] = useState(false);

  const { data: wsData, isLoading: loadW, error: errW, refetch: refetchW } = useApi(
    () => workshopService.list({ page_size: 50 }), []
  );
  const { data: trData, isLoading: loadT, error: errT, refetch: refetchT } = useApi(
    () => trainingService.list({ page_size: 50 }), []
  );

  const workshops: Workshop[] = wsData?.items ?? [];
  const trainings: Training[] = trData?.items ?? [];

  const openCreate = () => {
    if (tab === 'workshops') {
      setWsForm(emptyWsForm);
      setWsModal({ open: true, editId: null });
    } else {
      setTrForm(emptyTrForm);
      setTrModal({ open: true, editId: null });
    }
  };

  const openEditWorkshop = (ws: Workshop) => {
    setWsForm({
      title: ws.title,
      description: ws.description,
      facilitator: ws.facilitator,
      category: ws.category,
      date: ws.date,
      time: ws.time,
      duration_minutes: ws.duration,
      location: ws.location,
      mode: ws.mode,
      capacity: ws.capacity,
      status: ws.status,
    });
    setWsModal({ open: true, editId: ws.id });
  };

  const openEditTraining = (tr: Training) => {
    setTrForm({
      title: tr.title,
      description: tr.description,
      category: tr.category,
      instructor: tr.instructor,
      duration_hours: tr.duration,
      module_count: tr.modules,
      level: tr.level,
      capacity: tr.capacity,
      start_date: tr.startDate,
      end_date: tr.endDate,
      status: tr.status,
    });
    setTrModal({ open: true, editId: tr.id });
  };

  const saveWorkshop = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (wsModal.editId) {
        await workshopService.update(wsModal.editId, {
          title: wsForm.title,
          description: wsForm.description,
          facilitator: wsForm.facilitator,
          date: wsForm.date,
          time: wsForm.time,
          duration_minutes: Number(wsForm.duration_minutes),
          location: wsForm.location,
          mode: wsForm.mode,
          capacity: Number(wsForm.capacity),
          status: wsForm.status,
        });
        toast.success('Updated', 'Workshop updated successfully.');
      } else {
        await workshopService.create({
          title: wsForm.title,
          description: wsForm.description,
          facilitator: wsForm.facilitator,
          category: wsForm.category,
          date: wsForm.date,
          time: wsForm.time,
          duration_minutes: Number(wsForm.duration_minutes),
          location: wsForm.location,
          mode: wsForm.mode,
          capacity: Number(wsForm.capacity),
        });
        toast.success('Created', 'Workshop created successfully.');
      }
      setWsModal({ open: false, editId: null });
      refetchW();
    } catch (err: unknown) {
      toast.error('Save failed', getApiErrorMessage(err, 'Please check the form fields.'));
    } finally {
      setSaving(false);
    }
  };

  const saveTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (trModal.editId) {
        await trainingService.update(trModal.editId, {
          title: trForm.title,
          description: trForm.description,
          instructor: trForm.instructor,
          capacity: Number(trForm.capacity),
          start_date: trForm.start_date,
          end_date: trForm.end_date,
          status: trForm.status,
        });
        toast.success('Updated', 'Training updated successfully.');
      } else {
        await trainingService.create({
          title: trForm.title,
          description: trForm.description,
          category: trForm.category,
          instructor: trForm.instructor,
          duration_hours: Number(trForm.duration_hours),
          module_count: Number(trForm.module_count),
          level: trForm.level,
          capacity: Number(trForm.capacity),
          start_date: trForm.start_date,
          end_date: trForm.end_date,
        });
        toast.success('Created', 'Training programme created successfully.');
      }
      setTrModal({ open: false, editId: null });
      refetchT();
    } catch (err: unknown) {
      toast.error('Save failed', getApiErrorMessage(err, 'Please check the form fields.'));
    } finally {
      setSaving(false);
    }
  };

  const archiveWorkshop = async (id: string, name: string) => {
    try {
      await workshopService.archive(id);
      toast.success('Archived', `"${name}" has been archived.`);
      refetchW();
    } catch { toast.error('Failed', 'Please try again.'); }
  };

  const archiveTraining = async (id: string, name: string) => {
    try {
      await trainingService.archive(id);
      toast.success('Archived', `"${name}" has been archived.`);
      refetchT();
    } catch { toast.error('Failed', 'Please try again.'); }
  };

  const isLoading = tab === 'workshops' ? loadW : loadT;
  const error     = tab === 'workshops' ? errW  : errT;
  const refetch   = tab === 'workshops' ? refetchW : refetchT;

  return (
    <div>
      <div className="page-header">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="page-title">Services & Programs Management</h1>
            <p className="page-subtitle">Create and manage workshops, trainings, and counselling services</p>
          </div>
          <button className="btn-primary btn-sm" onClick={openCreate}>
            <Plus size={15} />Create New
          </button>
        </div>
      </div>

      <div className="flex gap-1 p-1 bg-white border border-border rounded-lg w-fit mb-6">
        {(['workshops', 'trainings'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 text-sm font-medium rounded-md capitalize transition-colors ${tab === t ? 'bg-primary text-white' : 'text-secondary-text hover:bg-ivory'}`}>
            {t}
          </button>
        ))}
      </div>

      {isLoading ? <LoadingSkeleton rows={4} /> : error ? <ApiErrorState error={error} onRetry={refetch} /> : (
        <>
          {tab === 'workshops' && (
            <div className="space-y-4">
              {workshops.map(ws => (
                <div key={ws.id} className="card p-5">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <StatusBadge status={ws.status} size="sm" />
                        <span className="text-xs text-secondary-text capitalize">{ws.mode}</span>
                      </div>
                      <h4 className="font-heading font-semibold text-main-text mb-1">{ws.title}</h4>
                      <p className="text-sm text-secondary-text mb-3 line-clamp-2">{ws.description}</p>
                      <div className="flex flex-wrap gap-4 text-xs text-secondary-text">
                        <span className="flex items-center gap-1"><Calendar size={12} />{format(parseISO(ws.date), 'MMM d, yyyy')}</span>
                        <span className="flex items-center gap-1"><Clock size={12} />{ws.duration} min</span>
                        <span className="flex items-center gap-1"><Users size={12} />{ws.registered}/{ws.capacity}</span>
                      </div>
                      <div className="mt-3">
                        <ProgressBar value={ws.capacity > 0 ? (ws.registered / ws.capacity) * 100 : 0} size="sm"
                          label={`${ws.registered}/${ws.capacity} registered`} />
                      </div>
                    </div>
                    <div className="flex sm:flex-col gap-2 flex-shrink-0">
                      <button className="btn-secondary btn-sm" onClick={() => openEditWorkshop(ws)}>
                        <Edit2 size={13} />Edit
                      </button>
                      <button className="btn-ghost btn-sm text-secondary-text" onClick={() => archiveWorkshop(ws.id, ws.title)}>
                        <Archive size={13} />Archive
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'trainings' && (
            <div className="space-y-4">
              {trainings.map(tr => (
                <div key={tr.id} className="card p-5">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <StatusBadge status={tr.status} size="sm" />
                        <span className="text-xs bg-secondary-text/10 text-secondary-text px-2 py-0.5 rounded capitalize">{tr.level}</span>
                      </div>
                      <h4 className="font-heading font-semibold text-main-text mb-1">{tr.title}</h4>
                      <p className="text-sm text-secondary-text mb-3 line-clamp-2">{tr.description}</p>
                      <div className="flex flex-wrap gap-4 text-xs text-secondary-text">
                        <span>{tr.modules} modules · {tr.duration}h total</span>
                        <span><Users size={12} className="inline mr-1" />{tr.enrolledCount}/{tr.capacity} enrolled</span>
                        <span>{format(parseISO(tr.startDate), 'MMM d')} – {format(parseISO(tr.endDate), 'MMM d, yyyy')}</span>
                      </div>
                      <div className="mt-3">
                        <ProgressBar value={tr.capacity > 0 ? (tr.enrolledCount / tr.capacity) * 100 : 0} size="sm"
                          label={`${tr.enrolledCount}/${tr.capacity} enrolled`} />
                      </div>
                    </div>
                    <div className="flex sm:flex-col gap-2 flex-shrink-0">
                      <button className="btn-secondary btn-sm" onClick={() => openEditTraining(tr)}>
                        <Edit2 size={13} />Edit
                      </button>
                      <button className="btn-ghost btn-sm text-secondary-text" onClick={() => archiveTraining(tr.id, tr.title)}>
                        <Archive size={13} />Archive
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Workshop Modal */}
      <Modal
        isOpen={wsModal.open}
        onClose={() => setWsModal({ open: false, editId: null })}
        title={wsModal.editId ? 'Edit Workshop' : 'Create Workshop'}
        size="lg"
      >
        <form onSubmit={saveWorkshop} className="p-6 space-y-4">
          <FormInput label="Title" value={wsForm.title} onChange={e => setWsForm(f => ({ ...f, title: e.target.value }))} required />
          <FormTextarea label="Description" value={wsForm.description} onChange={e => setWsForm(f => ({ ...f, description: e.target.value }))} rows={3} />
          <div className="grid grid-cols-2 gap-4">
            <FormInput label="Facilitator" value={wsForm.facilitator} onChange={e => setWsForm(f => ({ ...f, facilitator: e.target.value }))} required />
            <FormSelect
              label="Category"
              value={wsForm.category}
              onChange={e => setWsForm(f => ({ ...f, category: e.target.value }))}
              disabled={!!wsModal.editId}
              options={[
                { value: 'stress-management', label: 'Stress Management' },
                { value: 'mindfulness', label: 'Mindfulness' },
                { value: 'resilience', label: 'Resilience' },
                { value: 'anxiety', label: 'Anxiety' },
                { value: 'sleep', label: 'Sleep' },
                { value: 'relationships', label: 'Relationships' },
              ]}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <FormInput label="Date" type="date" value={wsForm.date} onChange={e => setWsForm(f => ({ ...f, date: e.target.value }))} required />
            <FormInput label="Time" type="time" value={wsForm.time} onChange={e => setWsForm(f => ({ ...f, time: e.target.value }))} required />
            <FormInput label="Duration (min)" type="number" value={wsForm.duration_minutes} onChange={e => setWsForm(f => ({ ...f, duration_minutes: Number(e.target.value) }))} required />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <FormInput label="Location" value={wsForm.location} onChange={e => setWsForm(f => ({ ...f, location: e.target.value }))} required />
            <FormSelect
              label="Mode"
              value={wsForm.mode}
              onChange={e => setWsForm(f => ({ ...f, mode: e.target.value }))}
              options={[
                { value: 'in-person', label: 'In-Person' },
                { value: 'online', label: 'Online' },
                { value: 'hybrid', label: 'Hybrid' },
              ]}
            />
            <FormInput label="Capacity" type="number" value={wsForm.capacity} onChange={e => setWsForm(f => ({ ...f, capacity: Number(e.target.value) }))} required />
          </div>
          {wsModal.editId && (
            <FormSelect
              label="Status"
              value={wsForm.status}
              onChange={e => setWsForm(f => ({ ...f, status: e.target.value }))}
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'ongoing', label: 'Ongoing' },
                { value: 'completed', label: 'Completed' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
            />
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setWsModal({ open: false, editId: null })} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving…' : 'Save Workshop'}</button>
          </div>
        </form>
      </Modal>

      {/* Training Modal */}
      <Modal
        isOpen={trModal.open}
        onClose={() => setTrModal({ open: false, editId: null })}
        title={trModal.editId ? 'Edit Training' : 'Create Training Programme'}
        size="lg"
      >
        <form onSubmit={saveTraining} className="p-6 space-y-4">
          <FormInput label="Title" value={trForm.title} onChange={e => setTrForm(f => ({ ...f, title: e.target.value }))} required />
          <FormTextarea label="Description" value={trForm.description} onChange={e => setTrForm(f => ({ ...f, description: e.target.value }))} rows={3} />
          <div className="grid grid-cols-2 gap-4">
            <FormInput label="Instructor" value={trForm.instructor} onChange={e => setTrForm(f => ({ ...f, instructor: e.target.value }))} required />
            <FormSelect
              label="Category"
              value={trForm.category}
              onChange={e => setTrForm(f => ({ ...f, category: e.target.value }))}
              disabled={!!trModal.editId}
              options={[
                { value: 'mental-health-literacy', label: 'Mental Health Literacy' },
                { value: 'peer-support', label: 'Peer Support' },
                { value: 'crisis-response', label: 'Crisis Response' },
                { value: 'mindfulness-facilitator', label: 'Mindfulness Facilitator' },
                { value: 'wellness-coaching', label: 'Wellness Coaching' },
              ]}
            />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <FormInput label="Duration (hrs)" type="number" value={trForm.duration_hours} onChange={e => setTrForm(f => ({ ...f, duration_hours: Number(e.target.value) }))} disabled={!!trModal.editId} required />
            <FormInput label="Modules" type="number" value={trForm.module_count} onChange={e => setTrForm(f => ({ ...f, module_count: Number(e.target.value) }))} disabled={!!trModal.editId} required />
            <FormInput label="Capacity" type="number" value={trForm.capacity} onChange={e => setTrForm(f => ({ ...f, capacity: Number(e.target.value) }))} required />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <FormSelect
              label="Level"
              value={trForm.level}
              onChange={e => setTrForm(f => ({ ...f, level: e.target.value }))}
              disabled={!!trModal.editId}
              options={[
                { value: 'beginner', label: 'Beginner' },
                { value: 'intermediate', label: 'Intermediate' },
                { value: 'advanced', label: 'Advanced' },
              ]}
            />
            <FormInput label="Start Date" type="date" value={trForm.start_date} onChange={e => setTrForm(f => ({ ...f, start_date: e.target.value }))} required />
            <FormInput label="End Date" type="date" value={trForm.end_date} onChange={e => setTrForm(f => ({ ...f, end_date: e.target.value }))} required />
          </div>
          {trModal.editId && (
            <FormSelect
              label="Status"
              value={trForm.status}
              onChange={e => setTrForm(f => ({ ...f, status: e.target.value }))}
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'active', label: 'Active' },
                { value: 'completed', label: 'Completed' },
                { value: 'cancelled', label: 'Cancelled' },
              ]}
            />
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setTrModal({ open: false, editId: null })} className="btn-ghost flex-1">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving…' : 'Save Training'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
