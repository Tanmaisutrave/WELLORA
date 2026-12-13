import React, { useEffect, useState } from 'react';
import { CalendarOff, Clock, Plus, Save, Trash2, Copy } from 'lucide-react';
import {
  counsellorService,
  type AvailabilityPeriod,
  type CounsellorWeeklyAvailability,
  type WeekdayAvailability,
} from '../../services/counsellorService';
import { getApiErrorMessage } from '../../services/apiClient';
import { toast } from '../../store/toastStore';

const TIMEZONES = [
  'UTC',
  'Europe/London',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Asia/Kolkata',
  'Asia/Singapore',
  'Australia/Sydney',
];

const PERIOD_LABELS: Record<AvailabilityPeriod, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

interface AvailabilityManagerProps {
  availability: CounsellorWeeklyAvailability;
  onChange: (updated: CounsellorWeeklyAvailability) => void;
}

export const AvailabilityManager: React.FC<AvailabilityManagerProps> = ({
  availability,
  onChange,
}) => {
  const [timezone, setTimezone] = useState(availability.timezone || 'UTC');
  const [days, setDays] = useState<WeekdayAvailability[]>(availability.days);
  const [selectedDow, setSelectedDow] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [leaveDate, setLeaveDate] = useState('');
  const [leaveReason, setLeaveReason] = useState('');
  const [addingLeave, setAddingLeave] = useState(false);
  const [removingLeaveId, setRemovingLeaveId] = useState<number | null>(null);

  useEffect(() => {
    setTimezone(availability.timezone || 'UTC');
    setDays(availability.days);
  }, [availability]);

  const currentDay = days.find((d) => d.day_of_week === selectedDow) ?? days[0];

  const updateDay = (dow: number, updater: (d: WeekdayAvailability) => WeekdayAvailability) => {
    setSaveError(null);
    setDays((prev) => prev.map((d) => (d.day_of_week === dow ? updater(d) : d)));
  };

  const updatePeriod = (
    dow: number,
    period: AvailabilityPeriod,
    patch: Partial<{ is_enabled: boolean; start_time: string; end_time: string }>,
  ) => {
    updateDay(dow, (d) => ({
      ...d,
      periods: d.periods.map((p) => (p.period === period ? { ...p, ...patch } : p)),
    }));
  };

  const validateSchedule = (): string | null => {
    for (const d of days) {
      const enabled = d.periods.filter((p) => p.is_enabled);
      for (const p of enabled) {
        if (p.start_time >= p.end_time) {
          return `${d.day_name} ${PERIOD_LABELS[p.period]}: start time must be earlier than end time.`;
        }
      }
      const sorted = [...enabled].sort((a, b) => a.start_time.localeCompare(b.start_time));
      for (let i = 0; i < sorted.length - 1; i++) {
        if (sorted[i].end_time > sorted[i + 1].start_time) {
          return `${d.day_name}: ${PERIOD_LABELS[sorted[i].period]} and ${PERIOD_LABELS[sorted[i + 1].period]} cannot overlap.`;
        }
      }
    }
    return null;
  };

  const handleSave = async () => {
    const validationErr = validateSchedule();
    if (validationErr) {
      setSaveError(validationErr);
      toast.error('Invalid schedule', validationErr);
      return;
    }

    setSaving(true);
    setSaveError(null);
    try {
      const updated = await counsellorService.saveAvailability({
        timezone,
        days: days.map((d) => ({
          day_of_week: d.day_of_week,
          is_active: d.is_active,
          periods: d.periods,
        })),
      });
      onChange(updated);
      toast.success('Schedule saved', 'Your weekly availability has been updated.');
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'Failed to save schedule.');
      setSaveError(msg);
      toast.error('Save failed', msg);
    } finally {
      setSaving(false);
    }
  };

  const copySelectedToWeekdays = () => {
    if (!currentDay) return;
    setSaveError(null);
    setDays((prev) =>
      prev.map((d) =>
        d.day_of_week < 5
          ? {
              ...d,
              is_active: currentDay.is_active,
              periods: currentDay.periods.map((p) => ({ ...p })),
            }
          : d,
      ),
    );
    toast.info('Copied to Mon–Fri', 'Click Save Schedule to persist changes.');
  };

  const handleAddUnavailableDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveDate) return;
    setAddingLeave(true);
    try {
      const created = await counsellorService.addUnavailableDate({
        date: leaveDate,
        reason: leaveReason.trim() || undefined,
      });
      onChange({
        ...availability,
        unavailable_dates: [...availability.unavailable_dates, created].sort((a, b) =>
          a.date.localeCompare(b.date),
        ),
      });
      setLeaveDate('');
      setLeaveReason('');
      toast.success('Date marked unavailable', `${created.date} blocked from bookings.`);
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'Could not add unavailable date.');
      toast.error('Failed', msg);
    } finally {
      setAddingLeave(false);
    }
  };

  const handleRemoveUnavailableDate = async (id: number) => {
    setRemovingLeaveId(id);
    try {
      await counsellorService.removeUnavailableDate(id);
      onChange({
        ...availability,
        unavailable_dates: availability.unavailable_dates.filter((d) => d.id !== id),
      });
      toast.success('Date restored', 'Unavailable date removed.');
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'Could not remove date.');
      toast.error('Failed', msg);
    } finally {
      setRemovingLeaveId(null);
    }
  };

  const todayIso = new Date().toISOString().split('T')[0];

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Weekly Schedule Editor */}
      <div className="lg:col-span-2 card p-6 bg-white">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-heading font-bold text-aubergine flex items-center gap-2">
              <Clock size={18} className="text-marigold-600" />
              Weekly Availability Schedule
            </h2>
            <p className="text-xs text-secondary-text mt-0.5">
              Configure working days and Morning, Afternoon, and Evening hours independently
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Schedule timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="form-input text-xs py-2 px-3 w-auto"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="btn-marigold btn-sm rounded-xl"
            >
              <Save size={14} />
              {saving ? 'Saving…' : 'Save Schedule'}
            </button>
          </div>
        </div>

        {/* Weekday Tabs */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {days.map((d) => {
            const enabledCount = d.is_active ? d.periods.filter((p) => p.is_enabled).length : 0;
            const isSelected = d.day_of_week === selectedDow;
            return (
              <button
                key={d.day_of_week}
                type="button"
                onClick={() => setSelectedDow(d.day_of_week)}
                className={`px-3.5 py-2 rounded-xl text-xs font-ui font-semibold border transition-all flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-aubergine text-white border-aubergine shadow-sm'
                    : 'bg-ivory text-aubergine border-ice-silver hover:border-aubergine/40'
                }`}
              >
                <span>{d.day_name.slice(0, 3)}</span>
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    enabledCount > 0
                      ? isSelected
                        ? 'bg-marigold'
                        : 'bg-success'
                      : isSelected
                      ? 'bg-white/40'
                      : 'bg-secondary-text/30'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {saveError && (
          <div className="mb-4 p-3.5 rounded-xl bg-error/10 border border-error/25 text-xs text-error">
            {saveError}
          </div>
        )}

        {currentDay && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-lavender-light/55 border border-lavender">
              <div>
                <p className="text-sm font-ui font-bold text-aubergine">{currentDay.day_name}</p>
                <p className="text-xs text-secondary-text">
                  {currentDay.is_active
                    ? 'Students can book enabled periods on this weekday'
                    : 'Day marked inactive — no slots offered'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={copySelectedToWeekdays}
                  className="text-xs font-ui font-semibold text-mocha hover:underline flex items-center gap-1"
                >
                  <Copy size={12} /> Copy to Mon–Fri
                </button>
                <label className="flex items-center gap-2 cursor-pointer">
                  <span className="text-xs font-ui font-semibold text-aubergine">
                    {currentDay.is_active ? 'Active' : 'Inactive'}
                  </span>
                  <div className="relative">
                    <input
                      type="checkbox"
                      aria-label={`${currentDay.day_name} active`}
                      className="sr-only peer"
                      checked={currentDay.is_active}
                      onChange={(e) =>
                        updateDay(currentDay.day_of_week, (d) => ({
                          ...d,
                          is_active: e.target.checked,
                        }))
                      }
                    />
                    <div className="w-9 h-5 bg-ice-silver rounded-full peer-checked:bg-aubergine transition-colors" />
                    <div className="absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-4" />
                  </div>
                </label>
              </div>
            </div>

            <div className="space-y-3">
              {currentDay.periods.map((p) => (
                <div
                  key={p.period}
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border transition-colors ${
                    currentDay.is_active && p.is_enabled
                      ? 'bg-white border-ice-silver'
                      : 'bg-ivory/60 border-ice-silver/60 opacity-75'
                  }`}
                >
                  <label className="flex items-center gap-3 cursor-pointer min-w-[140px]">
                    <div className="relative">
                      <input
                        type="checkbox"
                        aria-label={`${currentDay.day_name} ${p.period} enabled`}
                        className="sr-only peer"
                        checked={p.is_enabled}
                        disabled={!currentDay.is_active}
                        onChange={(e) =>
                          updatePeriod(currentDay.day_of_week, p.period, {
                            is_enabled: e.target.checked,
                          })
                        }
                      />
                      <div className="w-8 h-4 bg-ice-silver rounded-full peer-checked:bg-aubergine transition-colors" />
                      <div className="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform peer-checked:translate-x-4" />
                    </div>
                    <span className="text-sm font-ui font-semibold text-aubergine">
                      {PERIOD_LABELS[p.period]}
                    </span>
                  </label>

                  <div className="flex items-center gap-2">
                    <input
                      type="time"
                      aria-label={`${currentDay.day_name} ${p.period} start`}
                      value={p.start_time}
                      disabled={!currentDay.is_active || !p.is_enabled}
                      onChange={(e) =>
                        updatePeriod(currentDay.day_of_week, p.period, {
                          start_time: e.target.value,
                        })
                      }
                      className="form-input text-xs py-1.5 px-2.5 w-28"
                    />
                    <span className="text-xs font-ui text-secondary-text">to</span>
                    <input
                      type="time"
                      aria-label={`${currentDay.day_name} ${p.period} end`}
                      value={p.end_time}
                      disabled={!currentDay.is_active || !p.is_enabled}
                      onChange={(e) =>
                        updatePeriod(currentDay.day_of_week, p.period, {
                          end_time: e.target.value,
                        })
                      }
                      className="form-input text-xs py-1.5 px-2.5 w-28"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Unavailable Dates / Leave Days */}
      <div className="card p-6 bg-white">
        <h2 className="text-lg font-heading font-bold text-aubergine flex items-center gap-2 mb-1">
          <CalendarOff size={18} className="text-mocha" />
          Unavailable Dates
        </h2>
        <p className="text-xs text-secondary-text mb-4">
          Block specific dates for leave, conferences, or campus holidays
        </p>

        <form onSubmit={handleAddUnavailableDate} className="space-y-3 mb-5">
          <div>
            <label className="form-label text-xs">Leave Date</label>
            <input
              type="date"
              aria-label="Unavailable leave date"
              min={todayIso}
              value={leaveDate}
              onChange={(e) => setLeaveDate(e.target.value)}
              className="form-input text-xs"
              required
            />
          </div>
          <div>
            <label className="form-label text-xs">Reason (optional)</label>
            <input
              type="text"
              aria-label="Unavailable date reason"
              value={leaveReason}
              onChange={(e) => setLeaveReason(e.target.value)}
              placeholder="e.g. Annual leave, Conference"
              className="form-input text-xs"
              maxLength={200}
            />
          </div>
          <button
            type="submit"
            disabled={addingLeave || !leaveDate}
            className="btn-secondary btn-sm w-full rounded-xl"
          >
            <Plus size={14} />
            {addingLeave ? 'Adding…' : 'Mark Date Unavailable'}
          </button>
        </form>

        <div className="border-t border-ice-silver pt-4">
          <p className="text-xs font-ui font-bold text-aubergine mb-2.5">
            Blocked Dates ({availability.unavailable_dates.length})
          </p>
          {availability.unavailable_dates.length === 0 ? (
            <p className="text-xs text-secondary-text py-4 text-center">
              No unavailable dates configured
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto scrollbar-thin">
              {availability.unavailable_dates.map((lv) => (
                <div
                  key={lv.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-ivory border border-ice-silver text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-ui font-bold text-aubergine">{lv.date}</p>
                    {lv.reason && (
                      <p className="text-[11px] text-secondary-text truncate">{lv.reason}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={removingLeaveId === lv.id}
                    onClick={() => handleRemoveUnavailableDate(lv.id)}
                    aria-label={`Remove unavailable date ${lv.date}`}
                    className="p-1.5 text-secondary-text hover:text-error rounded-lg transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
