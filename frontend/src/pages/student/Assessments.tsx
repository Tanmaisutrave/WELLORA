import React, { useState, useEffect } from 'react';
import { BarChart2, SmilePlus, TrendingUp, AlertCircle } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartCard } from '../../components/common/ChartCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { moodService } from '../../services/moodService';
import { assessmentService } from '../../services/assessmentService';
import { getApiErrorMessage } from '../../services/apiClient';
import { format } from 'date-fns';
import type { Assessment } from '../../types';

const moods = [
  { level: 1, label: 'Very Low', emoji: '😔', color: 'border-error bg-error/5 hover:border-error' },
  { level: 2, label: 'Low',      emoji: '😕', color: 'border-warning bg-warning/5 hover:border-warning' },
  { level: 3, label: 'Okay',     emoji: '😐', color: 'border-secondary-text/30 bg-ivory hover:border-secondary-text' },
  { level: 4, label: 'Good',     emoji: '🙂', color: 'border-success/50 bg-success/5 hover:border-success' },
  { level: 5, label: 'Excellent',emoji: '😊', color: 'border-success bg-success/10 hover:border-success' },
];

export const Assessments: React.FC = () => {
  const { user } = useAuthStore();
  const today = new Date().toISOString().split('T')[0];

  const [todayMood, setTodayMood]       = useState<number | null>(null);
  const [moodNotes, setMoodNotes]       = useState('');
  const [moodLogged, setMoodLogged]     = useState(false);
  const [loggingMood, setLoggingMood]   = useState(false);
  const [activeAss, setActiveAss]       = useState<Assessment | null>(null);
  const [answers, setAnswers]           = useState<Record<string, number>>({});
  const [result, setResult]             = useState<{ score: number; interpretation: string } | null>(null);
  const [submitting, setSubmitting]     = useState(false);

  const { data: moodHistory = [], error: errMoods, refetch: refetchMoods } =
    useApi(() => moodService.list(30), [user?.id]);

  const { data: trendData = [], refetch: refetchTrend } =
    useApi(() => moodService.trend(17), [user?.id]);

  const { data: assessments = [], isLoading: loadingA, error: errA, refetch: refetchA } =
    useApi<Assessment[]>(() => assessmentService.list(), []);

  const todaysEntry = moodHistory.find(m => m.date === today);

  useEffect(() => {
    if (todaysEntry) {
      setTodayMood(todaysEntry.mood);
      setMoodLogged(true);
    }
  }, [todaysEntry]);

  const logMood = async () => {
    if (!todayMood) return;
    setLoggingMood(true);
    try {
      await moodService.log({ date: today, mood: todayMood, notes: moodNotes || undefined });
      setMoodLogged(true);
      toast.success('Mood logged!', `You logged your mood as ${moods.find(m => m.level === todayMood)?.label}.`);
      refetchMoods();
      refetchTrend();
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, '');
      if (msg.includes('already')) {
        setMoodLogged(true);
        toast.info('Already logged', 'You have already logged your mood for today.');
      } else {
        toast.error('Failed to log mood', msg || 'Please try again.');
      }
    } finally {
      setLoggingMood(false);
    }
  };

  const submitAssessment = async () => {
    if (!activeAss) return;
    setSubmitting(true);
    try {
      const payload = activeAss.questions.map((q, i) => ({
        question_id: Number(q.id),
        value: answers[i] ?? 0,
      }));
      const res = await assessmentService.submit(activeAss.id, payload);
      setResult({ score: res.score, interpretation: res.interpretation });
      toast.success('Assessment complete', 'Your results have been recorded.');
    } catch {
      toast.error('Submission failed', 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (activeAss && !result) {
    return (
      <div className="max-w-2xl mx-auto">
        <button onClick={() => setActiveAss(null)} className="btn-ghost btn-sm mb-4">← Back</button>
        <div className="card p-6">
          <h2 className="text-xl font-heading font-bold text-main-text mb-1">{activeAss.title}</h2>
          <p className="text-xs text-secondary-text mb-6">
            Over the last 2 weeks, how often have you been bothered by each of the following?
          </p>
          <div className="space-y-6">
            {activeAss.questions.map((q, i) => (
              <div key={q.id}>
                <p className="text-sm font-medium text-main-text mb-3">{i + 1}. {q.text}</p>
                <div className="grid grid-cols-2 gap-2">
                  {q.options.map(opt => (
                    <button key={opt.value} onClick={() => setAnswers(prev => ({ ...prev, [i]: opt.value }))}
                      className={`p-2.5 rounded-lg border text-xs text-left transition-all ${
                        answers[i] === opt.value
                          ? 'border-primary bg-mint text-primary font-semibold'
                          : 'border-border hover:border-primary/30 hover:bg-ivory text-secondary-text'
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-3 bg-warning/5 border border-warning/20 rounded-lg flex items-start gap-2">
            <AlertCircle size={14} className="text-warning flex-shrink-0 mt-0.5" />
            <p className="text-xs text-secondary-text">
              This is a self-reflection tool and does not constitute a clinical diagnosis. Results are stored privately.
            </p>
          </div>
          <button className="btn-primary w-full mt-5" onClick={submitAssessment}
            disabled={submitting || Object.keys(answers).length < activeAss.questions.length}>
            {submitting ? 'Submitting…' : 'Submit Assessment'}
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card p-8 text-center">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <BarChart2 size={28} className="text-primary" />
          </div>
          <h2 className="text-xl font-heading font-bold text-main-text mb-2">Assessment Complete</h2>
          <div className="my-5 p-4 bg-ivory rounded-lg">
            <p className="text-3xl font-heading font-bold text-primary">{result.score}</p>
            <p className="text-sm text-secondary-text">Total Score</p>
          </div>
          <p className="text-sm text-secondary-text leading-relaxed mb-6">{result.interpretation}</p>
          <div className="p-3 bg-warning/5 border border-warning/20 rounded-lg mb-5 text-xs text-secondary-text">
            These results are for self-reflection only. Please speak with a counsellor if you have concerns.
          </div>
          <div className="flex gap-3">
            <button onClick={() => { setResult(null); setActiveAss(null); setAnswers({}); }} className="btn-secondary flex-1">
              Back to Assessments
            </button>
            <a href="/student/live-counselling" className="btn-primary flex-1">Talk to a Counsellor</a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Assessments & Mood Tracker</h1>
        <p className="page-subtitle">Track your mood and complete wellbeing assessments</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Mood logger */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <SmilePlus size={18} className="text-primary" />
            <h3 className="font-heading font-semibold text-main-text">How are you feeling today?</h3>
          </div>
            {todaysEntry ? (
              <div className="text-center py-4">
                <p className="text-3xl mb-2">{moods.find(m => m.level === todaysEntry.mood)?.emoji ?? '😊'}</p>
                <p className="font-semibold text-main-text">{todaysEntry.label}</p>
                <p className="text-sm text-secondary-text mt-1">Mood logged for today · {format(new Date(), 'MMM d')}</p>
                {todaysEntry.notes && (
                  <p className="text-xs text-secondary-text italic mt-2">"{todaysEntry.notes}"</p>
                )}
              </div>
            ) : moodLogged ? (
              <div className="text-center py-4">
                <p className="text-3xl mb-2">{moods.find(m => m.level === todayMood)?.emoji ?? '😊'}</p>
                <p className="font-semibold text-main-text">{moods.find(m => m.level === todayMood)?.label ?? 'Logged'}</p>
                <p className="text-sm text-secondary-text mt-1">Mood logged for today · {format(new Date(), 'MMM d')}</p>
              </div>
            ) : (
            <>
              <div className="grid grid-cols-5 gap-2 mb-4">
                {moods.map(m => (
                  <button key={m.level} onClick={() => setTodayMood(m.level)}
                    className={`flex flex-col items-center gap-1.5 p-2.5 rounded-xl border-2 transition-all ${todayMood === m.level ? m.color + ' scale-105' : 'border-border hover:border-primary/30'}`}>
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="text-[10px] font-medium text-main-text">{m.label}</span>
                  </button>
                ))}
              </div>
              <textarea value={moodNotes} onChange={e => setMoodNotes(e.target.value)}
                placeholder="Optional: add a note about how you're feeling…" rows={2} className="form-input mb-3 text-sm" />
              <button onClick={logMood} disabled={!todayMood || loggingMood} className="btn-primary w-full">
                {loggingMood ? 'Logging…' : 'Log Mood'}
              </button>
            </>
          )}
        </div>

        {/* Recent moods */}
        <div className="card p-5">
          <h3 className="font-heading font-semibold text-main-text mb-4">Recent Mood History</h3>
          {errMoods ? (
            <ApiErrorState error={errMoods} onRetry={refetchMoods} />
          ) : (
            <div className="space-y-2">
              {[...moodHistory].reverse().slice(0, 7).map(entry => {
              const m = moods.find(m => m.level === entry.mood);
              return (
                <div key={entry.id} className="flex items-center gap-3">
                  <span className="text-lg">{m?.emoji}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-main-text">{m?.label}</span>
                      <span className="text-xs text-secondary-text">{format(new Date(entry.date), 'MMM d')}</span>
                    </div>
                    <div className="mt-1 h-1.5 bg-border rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${(entry.mood / 5) * 100}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
            {moodHistory.length === 0 && (
              <p className="text-xs text-secondary-text text-center py-4">No mood entries yet. Log your first mood above.</p>
            )}
            </div>
          )}
        </div>
      </div>

      {/* Mood trend chart */}
      <ChartCard title="Mood Trend" subtitle="Daily mood score from 1 (Very Low) to 5 (Excellent)" className="mb-6">
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E4E9E4" />
            <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#758078' }} />
            <YAxis domain={[1, 5]} tick={{ fontSize: 10, fill: '#758078' }} ticks={[1,2,3,4,5]} />
            <Tooltip formatter={(v: number) => [moods.find(m => m.level === v)?.label ?? v, 'Mood']} />
            <Line type="monotone" dataKey="mood" stroke="#173D35" strokeWidth={2}
              dot={{ fill: '#173D35', r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Assessments */}
      <div>
        <h2 className="text-base font-heading font-semibold text-main-text mb-4">Wellbeing Assessments</h2>
        <div className="bg-warning/5 border border-warning/20 rounded-lg p-3 mb-4 flex items-start gap-2">
          <AlertCircle size={15} className="text-warning flex-shrink-0 mt-0.5" />
          <p className="text-xs text-secondary-text">
            These assessments are for self-reflection only and are not clinical diagnostic tools.
          </p>
        </div>
        {loadingA ? <LoadingSkeleton rows={2} /> : errA ? <ApiErrorState error={errA} onRetry={refetchA} /> : (
          <div className="grid md:grid-cols-3 gap-4">
            {assessments.map(a => (
              <div key={a.id} className="card p-5">
                <div className="w-10 h-10 bg-mint rounded-lg flex items-center justify-center mb-3">
                  <BarChart2 size={18} className="text-primary" />
                </div>
                <h4 className="font-heading font-semibold text-main-text mb-1">{a.title}</h4>
                <p className="text-xs text-secondary-text mb-3">{a.description}</p>
                <div className="flex items-center gap-3 text-xs text-secondary-text mb-4">
                  <span>{a.questions.length} questions</span>
                  <span>{a.estimatedMinutes} min</span>
                </div>
                <button onClick={() => { setActiveAss(a); setAnswers({}); setResult(null); }}
                  className="btn-primary btn-sm w-full">
                  <TrendingUp size={14} />Start Assessment
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
