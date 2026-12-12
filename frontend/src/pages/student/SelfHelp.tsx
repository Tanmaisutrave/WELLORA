import React, { useState, useMemo } from 'react';
import { BookOpen, Clock, ChevronDown, ChevronUp, CheckCircle, Play } from 'lucide-react';
import { SearchBar } from '../../components/common/SearchBar';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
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
  easy: 'bg-success/10 text-success', medium: 'bg-warning/10 text-warning', challenging: 'bg-error/10 text-error',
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

  if (isLoading) return (
    <div>
      <div className="page-header"><h1 className="page-title">Self-Help Centre</h1></div>
      <LoadingSkeleton rows={4} />
    </div>
  );
  if (error) return (
    <div>
      <div className="page-header"><h1 className="page-title">Self-Help Centre</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Self-Help Centre</h1>
        <p className="page-subtitle">Guided exercises, meditations, and wellbeing activities</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        {[
          { label: 'Total Activities', value: activities.length },
          { label: 'Completed Today',  value: completed.length, color: 'text-success' },
          { label: 'Available Categories', value: 7 },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className={`text-2xl font-heading font-bold ${s.color ?? 'text-primary'}`}>{s.value}</p>
            <p className="text-xs text-secondary-text mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <SearchBar value={search} onChange={setSearch} placeholder="Search activities…" className="flex-1 max-w-sm" />
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(categoryLabels) as Array<SelfHelpCategory | 'all'>).map(cat => (
            <button key={cat} onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${category === cat ? 'bg-primary text-white border-primary' : 'border-border text-secondary-text hover:bg-mint'}`}>
              {categoryLabels[cat]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<BookOpen size={28} />} title="No activities found" description="Try adjusting your search or category filter" />
      ) : (
        <div className="space-y-3">
          {filtered.map(activity => (
            <div key={activity.id} className={`card overflow-hidden transition-all ${completed.includes(activity.id) ? 'border-success/30 bg-success/2' : ''}`}>
              <div className="p-5 cursor-pointer hover:bg-ivory transition-colors"
                onClick={() => setExpanded(expanded === activity.id ? null : activity.id)}>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {completed.includes(activity.id)
                      ? <CheckCircle size={20} className="text-success flex-shrink-0 mt-0.5" />
                      : <div className="w-5 h-5 border-2 border-border rounded-full flex-shrink-0 mt-0.5" />}
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="font-heading font-semibold text-main-text">{activity.title}</h4>
                        {completed.includes(activity.id) && (
                          <span className="badge bg-success/10 text-success text-xs">Completed</span>
                        )}
                      </div>
                      <p className="text-sm text-secondary-text">{activity.description}</p>
                      <div className="flex flex-wrap gap-3 mt-2">
                        <span className="flex items-center gap-1 text-xs text-secondary-text">
                          <Clock size={11} /> {activity.duration} min
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded font-medium ${difficultyColor[activity.difficulty]}`}>
                          {activity.difficulty}
                        </span>
                        <span className="text-xs bg-mint text-primary px-2 py-0.5 rounded capitalize">
                          {activity.category}
                        </span>
                      </div>
                    </div>
                  </div>
                  {expanded === activity.id
                    ? <ChevronUp size={16} className="text-secondary-text flex-shrink-0 mt-1" />
                    : <ChevronDown size={16} className="text-secondary-text flex-shrink-0 mt-1" />}
                </div>
              </div>
              {expanded === activity.id && (
                <div className="border-t border-border">
                  <div className="p-5 grid md:grid-cols-2 gap-6">
                    <div>
                      <h5 className="text-sm font-semibold text-main-text mb-3">Instructions</h5>
                      <ol className="space-y-2">
                        {activity.instructions.map((step, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm text-secondary-text">
                            <span className="w-5 h-5 bg-primary/10 text-primary rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5">{i + 1}</span>
                            {step}
                          </li>
                        ))}
                      </ol>
                    </div>
                    <div>
                      <h5 className="text-sm font-semibold text-main-text mb-3">Benefits</h5>
                      <ul className="space-y-2">
                        {activity.benefits.map((b, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-secondary-text">
                            <CheckCircle size={13} className="text-success flex-shrink-0 mt-0.5" />{b}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="px-5 pb-5 flex gap-3">
                    <button onClick={() => markComplete(activity)}
                      disabled={completed.includes(activity.id) || completingId === activity.id}
                      className={`btn-sm ${completed.includes(activity.id) ? 'btn-secondary opacity-60 cursor-not-allowed' : 'btn-primary'}`}>
                      <Play size={14} />
                      {completingId === activity.id ? 'Recording…' : completed.includes(activity.id) ? 'Completed' : 'Mark as Completed'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
