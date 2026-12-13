import React, { useState, useMemo } from 'react';
import { BookOpen, Clock, ChevronDown, CheckCircle2, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { SearchBar } from '../../components/common/SearchBar';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { resourceService } from '../../services/resourceService';
import { activityService } from '../../services/activityService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { SelfHelpActivity, SelfHelpCategory } from '../../types';

const categoryLabels: Record<SelfHelpCategory | 'all', string> = {
  all: 'All', meditation: 'Meditation', breathing: 'Breathing', journaling: 'Journaling',
  exercise: 'Exercise', sleep: 'Sleep', nutrition: 'Nutrition', social: 'Social',
};

const difficultyColor = {
  easy: 'bg-success/10 text-success',
  medium: 'bg-marigold-100 text-marigold-800',
  challenging: 'bg-error/10 text-error',
};

export const SelfHelp: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<SelfHelpCategory | 'all'>('all');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [completingId, setCompletingId] = useState<string | null>(null);

  const { data: activities = [], isLoading, error, refetch } =
    useApi<SelfHelpActivity[]>(() => resourceService.getSelfHelp(), []);

  const today = new Date().toISOString().split('T')[0];
  const { data: mySelfHelp, refetch: refetchMySelfHelp } = useApi(
    () => activityService.getMyActivities({ activity_type: 'self-help', date_from: today, date_to: today, page_size: 50 }),
    []
  );

  const completed = useMemo(() => {
    const fromApi = (mySelfHelp?.items ?? [])
      .filter((a: { status: string; relatedId?: string }) => a.status === 'completed' && a.relatedId)
      .map((a: { relatedId?: string }) => a.relatedId as string);
    return Array.from(new Set([...fromApi, ...completedIds]));
  }, [mySelfHelp, completedIds]);

  const filtered = activities.filter(a => {
    const matchSearch = !search || a.title.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === 'all' || a.category === category;
    return matchSearch && matchCat;
  });

  const markComplete = async (activity: SelfHelpActivity) => {
    if (completed.includes(activity.id) || completingId === activity.id) return;
    setCompletingId(activity.id);
    try {
      await activityService.logSelfHelp({
        title: activity.title,
        description: activity.description,
        category: activity.category,
        duration_minutes: activity.duration,
        related_id: activity.id,
      });
      setCompletedIds(prev => [...prev, activity.id]);
      toast.success('Activity completed!', `"${activity.title}" has been recorded to your activities.`);
      refetchMySelfHelp();
    } catch (err: unknown) {
      toast.error('Failed to record completion', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setCompletingId(null);
    }
  };

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Self-Help Centre</h1></div>
        <LoadingSkeleton rows={4} />
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Self-Help Centre</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title">Self-Help Centre</h1>
        <p className="page-subtitle">Guided exercises, meditations, and daily grounding practices</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Exercises', value: activities.length, tone: 'text-aubergine' },
          { label: 'Completed Today', value: completed.length, tone: 'text-success' },
          { label: 'Focus Categories', value: 7, tone: 'text-mocha' },
        ].map(s => (
          <TiltCard key={s.label} maxTilt={4} className="card p-5 bg-white text-center">
            <p className={`text-2xl sm:text-3xl font-heading font-bold ${s.tone}`}>{s.value}</p>
            <p className="text-xs font-ui text-secondary-text mt-1">{s.label}</p>
          </TiltCard>
        ))}
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <SearchBar value={search} onChange={setSearch} placeholder="Search exercises…" className="w-full md:w-72" />
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(categoryLabels) as Array<SelfHelpCategory | 'all'>).map(cat => (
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
      </div>

      {filtered.length === 0 ? (
        <div className="card bg-white">
          <EmptyState icon={<BookOpen size={28} />} title="No activities found" description="Try adjusting your search or category filter" />
        </div>
      ) : (
        <div className="space-y-3.5">
          {filtered.map(activity => {
            const isDone = completed.includes(activity.id);
            const isOpen = expanded === activity.id;
            return (
              <div
                key={activity.id}
                className={`card overflow-hidden transition-all bg-white ${
                  isDone ? 'border-success/35 bg-success/[0.02]' : ''
                }`}
              >
                <div
                  className="p-5 sm:p-6 cursor-pointer hover:bg-lavender-light/30 transition-colors"
                  onClick={() => setExpanded(isOpen ? null : activity.id)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      {isDone ? (
                        <CheckCircle2 size={20} className="text-success flex-shrink-0 mt-0.5" />
                      ) : (
                        <div className="w-5 h-5 border-2 border-lavender-muted rounded-full flex-shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h2 className="text-base font-heading font-bold text-aubergine">{activity.title}</h2>
                          {isDone && (
                            <span className="badge bg-success/10 text-success">Completed</span>
                          )}
                        </div>
                        <p className="text-sm text-secondary-text leading-relaxed">{activity.description}</p>
                        <div className="flex flex-wrap gap-2.5 mt-3">
                          <span className="inline-flex items-center gap-1 text-xs font-ui text-secondary-text">
                            <Clock size={12} /> {activity.duration} min
                          </span>
                          <span className={`text-[11px] font-ui px-2.5 py-0.5 rounded-full font-semibold capitalize ${difficultyColor[activity.difficulty]}`}>
                            {activity.difficulty}
                          </span>
                          <span className="text-[11px] font-ui bg-lavender text-aubergine px-2.5 py-0.5 rounded-full capitalize font-medium">
                            {activity.category}
                          </span>
                        </div>
                      </div>
                    </div>
                    <ChevronDown
                      size={18}
                      className={`flex-shrink-0 mt-1 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-aubergine' : 'text-secondary-text'
                      }`}
                    />
                  </div>
                </div>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      className="overflow-hidden border-t border-ice-silver bg-ivory/40"
                    >
                      <div className="p-6 grid md:grid-cols-2 gap-6">
                        <div>
                          <h3 className="text-sm font-ui font-bold text-aubergine mb-3">Instructions</h3>
                          <ol className="space-y-2.5">
                            {activity.instructions.map((step, i) => (
                              <li key={i} className="flex items-start gap-2.5 text-sm text-secondary-text leading-relaxed">
                                <span className="w-5 h-5 bg-aubergine text-marigold rounded-full text-[11px] font-ui font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                                  {i + 1}
                                </span>
                                <span>{step}</span>
                              </li>
                            ))}
                          </ol>
                        </div>
                        <div>
                          <h3 className="text-sm font-ui font-bold text-aubergine mb-3">Benefits</h3>
                          <ul className="space-y-2.5">
                            {activity.benefits.map((b, i) => (
                              <li key={i} className="flex items-start gap-2 text-sm text-secondary-text leading-relaxed">
                                <CheckCircle2 size={14} className="text-success flex-shrink-0 mt-1" />
                                <span>{b}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      <div className="px-6 pb-6">
                        <button
                          onClick={() => markComplete(activity)}
                          disabled={isDone || completingId === activity.id}
                          className={`btn-sm rounded-xl ${
                            isDone ? 'btn-secondary opacity-65 cursor-not-allowed' : 'btn-marigold'
                          }`}
                        >
                          <Play size={14} />
                          {completingId === activity.id ? 'Recording…' : isDone ? 'Completed Today' : 'Mark as Completed'}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
