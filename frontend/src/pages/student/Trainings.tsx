import React, { useState } from 'react';
import { Award, BookOpen, Clock, Users, ChevronRight, Download } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { ProgressBar } from '../../components/common/ProgressBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { trainingService } from '../../services/trainingService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Training, StudentTrainingProgress } from '../../types';

const levelColor = {
  beginner: 'bg-success/10 text-success',
  intermediate: 'bg-marigold-100 text-marigold-800',
  advanced: 'bg-error/10 text-error',
};

export const Trainings: React.FC = () => {
  const [tab, setTab] = useState<'all' | 'enrolled' | 'completed'>('all');
  const [enrollPending, setEnrollPending] = useState<string | null>(null);
  const [progressPending, setProgressPending] = useState<string | null>(null);

  const { data: trainingData, isLoading: loadingT, error: errT, refetch: refetchT } =
    useApi(() => trainingService.list({ page_size: 50 }), []);

  const { data: progressData = [], isLoading: loadingP, refetch: refetchP } =
    useApi<StudentTrainingProgress[]>(() => trainingService.getMyProgress(), []);

  const trainings: Training[] = trainingData?.items ?? [];

  const getProgress = (id: string) => progressData.find(p => p.trainingId === id);
  const isEnrolled = (id: string) => !!getProgress(id);

  const filtered = trainings.filter(t => {
    const prog = getProgress(t.id);
    if (tab === 'enrolled') return isEnrolled(t.id) && prog?.status !== 'completed';
    if (tab === 'completed') return prog?.status === 'completed';
    return true;
  });

  const handleEnroll = async (id: string, title: string) => {
    setEnrollPending(id);
    try {
      await trainingService.enrol(id);
      toast.success('Enrolled!', `You are now enrolled in "${title}".`);
      refetchT();
      refetchP();
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      toast.error('Enrolment failed', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setEnrollPending(null);
    }
  };

  const handleAdvanceModule = async (training: Training, progress: StudentTrainingProgress) => {
    const nextModule = Math.min(progress.totalModules, progress.completedModules + 1);
    setProgressPending(training.id);
    try {
      const updated = await trainingService.updateProgress(training.id, nextModule);
      if (updated.certificateId) {
        toast.success('Training Completed!', `Congratulations! Certificate ${updated.certificateId} issued.`);
      } else {
        toast.success('Module Completed', `Progress: ${updated.completedModules}/${updated.totalModules} modules.`);
      }
      refetchP();
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      toast.error('Update failed', getApiErrorMessage(err, 'Could not update progress.'));
    } finally {
      setProgressPending(null);
    }
  };

  if (loadingT || loadingP) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Specialised Trainings</h1></div>
        <LoadingSkeleton rows={4} />
      </div>
    );
  }
  if (errT) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Specialised Trainings</h1></div>
        <ApiErrorState error={errT} onRetry={refetchT} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title">Specialised Trainings</h1>
        <p className="page-subtitle">Structured skill programmes with certificates on completion</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Available Programmes', value: trainings.length, color: 'text-aubergine' },
          { label: 'Enrolled', value: progressData.length, color: 'text-aubergine' },
          { label: 'In Progress', value: progressData.filter(p => p.status === 'in-progress').length, color: 'text-marigold-700' },
          { label: 'Completed', value: progressData.filter(p => p.status === 'completed').length, color: 'text-success' },
        ].map(s => (
          <div key={s.label} className="card p-5 bg-white text-center">
            <p className={`text-2xl sm:text-3xl font-ui font-extrabold ${s.color}`}>{s.value}</p>
            <p className="text-xs font-ui text-secondary-text mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-1 p-1 bg-white border border-ice-silver rounded-xl w-fit">
        {(['all', 'enrolled', 'completed'] as const).map(t => (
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

      <div className="space-y-4">
        {filtered.map(training => {
          const progress = getProgress(training.id);
          const enrolled = isEnrolled(training.id);
          const pct = progress ? Math.round((progress.completedModules / progress.totalModules) * 100) : 0;

          return (
            <div key={training.id} className="card-hover p-6 bg-white">
              <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                <div className="flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-2.5">
                    <StatusBadge status={training.status} />
                    <span className={`text-[11px] font-ui px-2.5 py-0.5 rounded-full font-semibold capitalize ${levelColor[training.level]}`}>
                      {training.level}
                    </span>
                    {progress?.certificateId && (
                      <span className="badge bg-marigold-100 text-marigold-800">Certificate Earned</span>
                    )}
                  </div>
                  <h2 className="text-lg font-heading font-bold text-aubergine mb-1.5">{training.title}</h2>
                  <p className="text-sm text-secondary-text mb-4 leading-relaxed">{training.description}</p>
                  <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-ui text-secondary-text">
                    <span className="flex items-center gap-1.5"><BookOpen size={13} className="text-mocha" /> {training.modules} modules</span>
                    <span className="flex items-center gap-1.5"><Clock size={13} className="text-mocha" /> {training.duration} hrs total</span>
                    <span className="flex items-center gap-1.5"><Users size={13} className="text-mocha" /> {training.enrolledCount}/{training.capacity} enrolled</span>
                    <span>Instructor: <span className="font-semibold text-aubergine">{training.instructor}</span></span>
                  </div>
                  <p className="text-xs font-ui text-secondary-text mt-2">
                    {format(parseISO(training.startDate), 'MMM d')} – {format(parseISO(training.endDate), 'MMM d, yyyy')}
                  </p>
                </div>

                <div className="lg:w-60 flex-shrink-0 p-4 rounded-2xl bg-lavender-light/50 border border-lavender">
                  {enrolled && progress ? (
                    <div>
                      <ProgressBar
                        value={pct}
                        size="md"
                        color={pct === 100 ? 'success' : 'primary'}
                        showLabel
                        label={`${progress.completedModules}/${progress.totalModules} modules`}
                      />
                      {progress.certificateId ? (
                        <button
                          className="btn-sm btn-secondary w-full mt-3.5 rounded-xl"
                          onClick={() => toast.info('Certificate', `Certificate ID: ${progress.certificateId}`)}
                        >
                          <Download size={14} /> Download Certificate
                        </button>
                      ) : (
                        <button
                          className="btn-sm btn-marigold w-full mt-3.5 rounded-xl"
                          onClick={() => handleAdvanceModule(training, progress)}
                          disabled={progressPending === training.id}
                        >
                          <ChevronRight size={14} />
                          {progressPending === training.id ? 'Updating…' : 'Complete Next Module'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      className="btn-primary btn-sm w-full rounded-xl"
                      onClick={() => handleEnroll(training.id, training.title)}
                      disabled={enrollPending === training.id || training.enrolledCount >= training.capacity}
                    >
                      <Award size={14} />
                      {enrollPending === training.id ? 'Enrolling…' : training.enrolledCount >= training.capacity ? 'Full' : 'Enrol Now'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
