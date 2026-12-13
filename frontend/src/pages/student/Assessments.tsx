import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart2, SmilePlus, TrendingUp, AlertCircle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { ChartCard } from '../../components/common/ChartCard';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { moodService } from '../../services/moodService';
import { assessmentService } from '../../services/assessmentService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Assessment } from '../../types';

const moods = [
  { level: 1, label: 'Very Low', emoji: '😔', activeClass: 'border-error bg-error/8 ring-2 ring-error/20' },
  { level: 2, label: 'Low', emoji: '😕', activeClass: 'border-marigold-600 bg-marigold-50 ring-2 ring-marigold/25' },
  { level: 3, label: 'Okay', emoji: '😐', activeClass: 'border-mocha bg-mocha-soft ring-2 ring-mocha/20' },
  { level: 4, label: 'Good', emoji: '🙂', activeClass: 'border-aubergine bg-lavender ring-2 ring-aubergine/20' },
  { level: 5, label: 'Excellent', emoji: '😊', activeClass: 'border-success bg-success/10 ring-2 ring-success/20' },
];

export const Assessments: React.FC = () => {
  const { user } = useAuthStore();
  const today = new Date().toISOString().split('T')[0];

  const [todayMood, setTodayMood] = useState<number | null>(null);
  const [moodNotes, setMoodNotes] = useState('');
  const [moodLogged, setMoodLogged] = useState(false);
  const [loggingMood, setLoggingMood] = useState(false);
  const [activeAss, setActiveAss] = useState<Assessment | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<{ score: number; interpretation: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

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
    const answeredCount = Object.keys(answers).length;
    const totalQ = activeAss.questions.length;
    return (
      <div className="max-w-2xl mx-auto">
        <button onClick={() => setActiveAss(null)} className="btn-ghost btn-sm mb-4 rounded-full">
          <ArrowLeft size={14} /> Back to Assessments
        </button>
        <div className="card p-7 sm:p-8 bg-white">
          <div className="flex items-center justify-between gap-3 mb-2">
            <h1 className="text-2xl font-heading font-bold text-aubergine">{activeAss.title}</h1>
            <span className="px-3 py-1 rounded-full bg-lavender text-aubergine text-xs font-ui font-semibold">
              {answeredCount}/{totalQ}
            </span>
          </div>
          <p className="text-xs text-secondary-text mb-7">
            Over the last 2 weeks, how often have you been bothered by each of the following?
          </p>
          <div className="space-y-6">
            {activeAss.questions.map((q, i) => (
              <div key={q.id} className="p-4 rounded-2xl bg-ivory/80 border border-ice-silver/80">
                <p className="text-sm font-ui font-semibold text-aubergine mb-3">
                  {i + 1}. {q.text}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAnswers(prev => ({ ...prev, [i]: opt.value }))}
                      className={`p-3 rounded-xl border text-xs font-ui text-left transition-all ${
                        answers[i] === opt.value
                          ? 'border-aubergine bg-lavender text-aubergine font-semibold shadow-sm'
                          : 'border-ice-silver bg-white hover:border-aubergine/30 text-secondary-text'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 p-4 bg-marigold-50 border border-marigold-200 rounded-xl flex items-start gap-2.5">
            <AlertCircle size={15} className="text-marigold-700 flex-shrink-0 mt-0.5" />
            <p className="text-xs text-secondary-text leading-relaxed">
              This is a self-reflection tool and does not constitute a clinical diagnosis. Results are stored privately.
            </p>
          </div>
          <button
            className="btn-marigold btn-lg w-full rounded-xl mt-6"
            onClick={submitAssessment}
            disabled={submitting || answeredCount < totalQ}
          >
            {submitting ? 'Submitting…' : 'Submit Assessment'}
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="card p-8 sm:p-10 text-center bg-white">
          <div className="w-16 h-16 bg-lavender rounded-2xl flex items-center justify-center mx-auto mb-5 text-aubergine">
            <CheckCircle2 size={30} />
          </div>
          <h1 className="text-2xl font-heading font-bold text-aubergine mb-2">Assessment Complete</h1>
          <div className="my-6 p-5 bg-lavender-light/70 border border-lavender rounded-2xl max-w-xs mx-auto">
            <p className="text-4xl font-ui font-extrabold text-aubergine">{result.score}</p>
            <p className="text-xs font-ui font-semibold uppercase tracking-wider text-secondary-text mt-1">
              Total Score
            </p>
          </div>
          <p className="text-sm text-secondary-text leading-relaxed mb-6 max-w-lg mx-auto">
            {result.interpretation}
          </p>
          <div className="p-3.5 bg-marigold-50 border border-marigold-200 rounded-xl mb-6 text-xs text-secondary-text">
            These results are for self-reflection only. Please speak with a counsellor if you have concerns.
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => { setResult(null); setActiveAss(null); setAnswers({}); }}
              className="btn-secondary flex-1 rounded-xl"
            >
              Back to Assessments
            </button>
            <Link to="/student/live-counselling" className="btn-marigold flex-1 rounded-xl">
              Talk to a Counsellor
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="page-header mb-0">
        <h1 className="page-title">Assessments &amp; Mood Tracker</h1>
        <p className="page-subtitle">Track your daily mood patterns and complete guided wellbeing check-ins</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Mood Logger */}
        <div className="card p-6 bg-white">
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-9 h-9 rounded-xl bg-lavender text-aubergine flex items-center justify-center">
              <SmilePlus size={18} />
            </div>
            <div>
              <h2 className="text-base font-ui font-bold text-aubergine">How are you feeling today?</h2>
              <p className="text-xs text-secondary-text">Daily emotional check-in</p>
            </div>
          </div>

          {todaysEntry ? (
            <div className="text-center py-6 px-4 rounded-2xl bg-lavender-light/50 border border-lavender">
              <p className="text-4xl mb-2">{moods.find(m => m.level === todaysEntry.mood)?.emoji ?? '😊'}</p>
              <p className="font-heading text-xl font-bold text-aubergine">{todaysEntry.label}</p>
              <p className="text-xs font-ui text-secondary-text mt-1">
                Mood logged for today · {format(new Date(), 'MMM d')}
              </p>
              {todaysEntry.notes && (
                <p className="text-xs text-secondary-text italic mt-3 max-w-sm mx-auto">&ldquo;{todaysEntry.notes}&rdquo;</p>
              )}
            </div>
          ) : moodLogged ? (
            <div className="text-center py-6 px-4 rounded-2xl bg-lavender-light/50 border border-lavender">
              <p className="text-4xl mb-2">{moods.find(m => m.level === todayMood)?.emoji ?? '😊'}</p>
              <p className="font-heading text-xl font-bold text-aubergine">
                {moods.find(m => m.level === todayMood)?.label ?? 'Logged'}
              </p>
              <p className="text-xs font-ui text-secondary-text mt-1">
                Mood logged for today · {format(new Date(), 'MMM d')}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-5 gap-2.5 mb-4">
                {moods.map(m => (
                  <button
                    key={m.level}
                    type="button"
                    onClick={() => setTodayMood(m.level)}
                    className={`flex flex-col items-center gap-1.5 p-3 rounded-2xl border-2 transition-all ${
                      todayMood === m.level
                        ? `${m.activeClass} scale-[1.03]`
                        : 'border-ice-silver bg-ivory/60 hover:border-aubergine/30'
                    }`}
                  >
                    <span className="text-2xl">{m.emoji}</span>
                    <span className="text-[11px] font-ui font-semibold text-aubergine">{m.label}</span>
                  </button>
                ))}
              </div>
              <textarea
                value={moodNotes}
                onChange={e => setMoodNotes(e.target.value)}
                placeholder="Optional: add a reflection on how your day is going…"
                rows={2}
                className="form-input mb-4 text-sm"
              />
              <button
                onClick={logMood}
                disabled={!todayMood || loggingMood}
                className="btn-marigold w-full rounded-xl"
              >
                {loggingMood ? 'Logging…' : 'Log Mood'}
              </button>
            </>
          )}
        </div>

        {/* Recent Mood History */}
        <div className="card p-6 bg-white">
          <h2 className="text-base font-ui font-bold text-aubergine mb-4">Recent Mood History</h2>
          {errMoods ? (
            <ApiErrorState error={errMoods} onRetry={refetchMoods} />
          ) : (
            <div className="space-y-3">
              {[...moodHistory].reverse().slice(0, 7).map(entry => {
                const m = moods.find(item => item.level === entry.mood);
                return (
                  <div key={entry.id} className="flex items-center gap-3">
                    <span className="text-xl w-7 text-center">{m?.emoji}</span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-ui font-semibold text-aubergine">{m?.label}</span>
                        <span className="text-[11px] font-ui text-secondary-text">
                          {format(new Date(entry.date), 'MMM d')}
                        </span>
                      </div>
                      <div className="h-2 bg-lavender-light rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-aubergine to-marigold rounded-full transition-all"
                          style={{ width: `${(entry.mood / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
              {moodHistory.length === 0 && (
                <p className="text-xs text-secondary-text text-center py-8">
                  No mood entries yet. Log your first mood to see history.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mood Trend Chart */}
      <ChartCard title="Mood Trend" subtitle="Daily mood score from 1 (Very Low) to 5 (Excellent)">
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
            <defs>
              <linearGradient id="assMoodFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3A0F34" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#E6E0F0" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#DDE3E8" vertical={false} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
            <YAxis domain={[1, 5]} tick={{ fontSize: 11, fill: '#6A5B68' }} ticks={[1, 2, 3, 4, 5]} axisLine={false} tickLine={false} />
            <Tooltip formatter={(v: number) => [moods.find(m => m.level === v)?.label ?? v, 'Mood']} />
            <Area
              type="monotone"
              dataKey="mood"
              stroke="#3A0F34"
              strokeWidth={2.5}
              fill="url(#assMoodFill)"
              dot={{ fill: '#EAAA00', stroke: '#3A0F34', strokeWidth: 1.5, r: 3.5 }}
              activeDot={{ r: 5.5, fill: '#EAAA00' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* Assessments */}
      <div>
        <h2 className="text-xl font-heading font-bold text-aubergine mb-3">Wellbeing Assessments</h2>
        <div className="bg-marigold-50 border border-marigold-200 rounded-xl p-3.5 mb-5 flex items-start gap-2.5">
          <AlertCircle size={16} className="text-marigold-700 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-secondary-text leading-relaxed">
            These assessments are for self-reflection only and are not clinical diagnostic instruments.
          </p>
        </div>

        {loadingA ? (
          <LoadingSkeleton rows={2} />
        ) : errA ? (
          <ApiErrorState error={errA} onRetry={refetchA} />
        ) : (
          <div className="grid md:grid-cols-3 gap-5">
            {assessments.map(a => (
              <TiltCard key={a.id} className="card p-6 bg-white h-full flex flex-col justify-between">
                <div>
                  <div className="w-11 h-11 bg-lavender rounded-xl flex items-center justify-center mb-4 text-aubergine">
                    <BarChart2 size={20} />
                  </div>
                  <h3 className="text-lg font-heading font-bold text-aubergine mb-1.5">{a.title}</h3>
                  <p className="text-xs text-secondary-text leading-relaxed mb-4">{a.description}</p>
                </div>
                <div>
                  <div className="flex items-center gap-3 text-xs font-ui text-secondary-text mb-4 pt-3 border-t border-ice-silver/70">
                    <span>{a.questions.length} questions</span>
                    <span>·</span>
                    <span>{a.estimatedMinutes} min</span>
                  </div>
                  <button
                    onClick={() => { setActiveAss(a); setAnswers({}); setResult(null); }}
                    className="btn-primary btn-sm w-full rounded-xl"
                  >
                    <TrendingUp size={14} /> Start Assessment
                  </button>
                </div>
              </TiltCard>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
