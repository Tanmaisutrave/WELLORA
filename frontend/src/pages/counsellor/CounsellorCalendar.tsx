import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Users, MessageSquare, Video } from 'lucide-react';
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays,
  isSameMonth, isSameDay, addMonths, subMonths, parseISO,
} from 'date-fns';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { AvailabilityManager } from '../../components/counsellor/AvailabilityManager';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import {
  counsellorService,
  type AvailabilityPeriod,
  type CounsellorWeeklyAvailability,
} from '../../services/counsellorService';
import { getApiErrorMessage } from '../../services/apiClient';

const typeIcon: Record<string, React.ReactNode> = {
  'face-to-face': <Users size={11} />, chat: <MessageSquare size={11} />, live: <Video size={11} />,
};

const PERIOD_TITLE: Record<AvailabilityPeriod, string> = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
};

export const CounsellorCalendar: React.FC = () => {
  const { user } = useAuthStore();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(new Date());
  const [availability, setAvailability] = useState<CounsellorWeeklyAvailability | null>(null);
  const [togglingPeriod, setTogglingPeriod] = useState<string | null>(null);

  const monthStr = format(currentMonth, 'yyyy-MM');

  const { data: appointments = [], isLoading, error, refetch } = useApi<Record<string, unknown>[]>(
    () => counsellorService.getCalendar(monthStr),
    [monthStr, user?.id]
  );

  const {
    data: availData,
    isLoading: loadingAvail,
    error: availError,
    refetch: refetchAvail,
  } = useApi<CounsellorWeeklyAvailability>(
    () => counsellorService.getAvailability(),
    [user?.id]
  );

  useEffect(() => {
    if (availData) setAvailability(availData);
  }, [availData]);

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 1 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 1 });

  const days: Date[] = [];
  let d = startDate;
  while (d <= endDate) {
    days.push(d);
    d = addDays(d, 1);
  }

  const getAptsForDay = (day: Date) =>
    appointments.filter(a => isSameDay(parseISO(a.date as string), day));

  const selectedApts = selectedDay ? getAptsForDay(selectedDay) : [];
  const selectedDayStr = selectedDay ? format(selectedDay, 'yyyy-MM-dd') : '';
  const selectedDow = selectedDay ? (selectedDay.getDay() + 6) % 7 : 0; // 0=Mon..6=Sun
  const selectedDayRule = availability?.days.find(dayRule => dayRule.day_of_week === selectedDow);
  const unavailableSet = new Set((availability?.unavailable_dates ?? []).map(u => u.date));
  const isSelectedUnavailable = selectedDayStr ? unavailableSet.has(selectedDayStr) : false;

  const handleQuickToggle = async (period: AvailabilityPeriod, nextEnabled: boolean) => {
    if (!availability) return;
    setTogglingPeriod(period);
    try {
      const updated = await counsellorService.toggleAvailabilityPeriod({
        day_of_week: selectedDow,
        period,
        is_enabled: nextEnabled,
      });
      setAvailability(updated);
      toast.success(
        `${selectedDayRule?.day_name ?? ''} ${PERIOD_TITLE[period]} ${nextEnabled ? 'enabled' : 'disabled'}`,
        'Your booking availability has been updated.',
      );
    } catch (err: unknown) {
      toast.error('Update failed', getApiErrorMessage(err, 'Please try again.'));
    } finally {
      setTogglingPeriod(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title">Appointment Calendar</h1>
        <p className="page-subtitle">View scheduled sessions and configure your weekly availability</p>
      </div>

      {isLoading || loadingAvail ? (
        <LoadingSkeleton rows={6} />
      ) : error || availError ? (
        <ApiErrorState error={error ?? availError ?? 'Failed to load'} onRetry={() => { refetch(); refetchAvail(); }} />
      ) : (
        <>
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 card p-6 bg-white">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-heading font-bold text-aubergine">
                  {format(currentMonth, 'MMMM yyyy')}
                </h2>
                <div className="flex gap-2">
                  <button
                    onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                    className="p-2 rounded-xl border border-ice-silver hover:bg-lavender text-aubergine transition-colors"
                    aria-label="Previous month"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button
                    onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                    className="p-2 rounded-xl border border-ice-silver hover:bg-lavender text-aubergine transition-colors"
                    aria-label="Next month"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 mb-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(dayName => (
                  <div key={dayName} className="text-center text-[11px] font-ui font-bold uppercase tracking-wider text-secondary-text py-1.5">
                    {dayName}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {days.map(day => {
                  const apts = getAptsForDay(day);
                  const isToday = isSameDay(day, new Date());
                  const isSelected = selectedDay && isSameDay(day, selectedDay);
                  const isCurMon = isSameMonth(day, currentMonth);
                  const isBlocked = unavailableSet.has(format(day, 'yyyy-MM-dd'));
                  return (
                    <div
                      key={day.toISOString()}
                      onClick={() => setSelectedDay(day)}
                      className={`min-h-[72px] p-1.5 rounded-xl cursor-pointer transition-all border ${
                        isSelected
                          ? 'bg-aubergine text-white border-aubergine shadow-sm'
                          : isBlocked
                          ? 'bg-error/5 border-error/25'
                          : isToday
                          ? 'bg-lavender-light border-aubergine/35'
                          : 'bg-ivory/40 border-transparent hover:border-ice-silver hover:bg-lavender-light/40'
                      } ${!isCurMon ? 'opacity-35' : ''}`}
                    >
                      <span
                        className={`text-xs font-ui font-bold block text-center mb-1 ${
                          isSelected ? 'text-marigold' : isToday ? 'text-aubergine' : 'text-main-text'
                        }`}
                      >
                        {format(day, 'd')}
                      </span>
                      <div className="space-y-0.5">
                        {isBlocked && (
                          <div
                            className={`text-[9px] font-ui px-1 py-0.5 rounded text-center font-semibold ${
                              isSelected ? 'bg-white/15 text-white' : 'bg-error/10 text-error'
                            }`}
                          >
                            Off
                          </div>
                        )}
                        {apts.slice(0, 2).map(apt => (
                          <div
                            key={apt.id as string}
                            className={`text-[9px] font-ui px-1.5 py-0.5 rounded truncate font-semibold ${
                              isSelected
                                ? 'bg-white/15 text-white'
                                : apt.status === 'confirmed'
                                ? 'bg-lavender text-aubergine'
                                : apt.status === 'pending'
                                ? 'bg-marigold-100 text-marigold-800'
                                : 'bg-success/10 text-success'
                            }`}
                          >
                            {apt.time as string} {(apt.student_name as string).split(' ')[0]}
                          </div>
                        ))}
                        {apts.length > 2 && (
                          <div className={`text-[9px] font-ui text-center ${isSelected ? 'text-lavender' : 'text-secondary-text'}`}>
                            +{apts.length - 2}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Selected Day Details */}
            <div className="card p-6 bg-white flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-heading font-bold text-aubergine mb-1">
                  {selectedDay ? format(selectedDay, 'EEEE, MMMM d') : 'Select a day'}
                </h2>
                <p className="text-xs font-ui text-secondary-text mb-4">
                  {selectedApts.length} appointment{selectedApts.length !== 1 ? 's' : ''} scheduled
                  {isSelectedUnavailable ? ' · Day marked unavailable' : ''}
                </p>

                {selectedApts.length === 0 ? (
                  <div className="text-center py-8 rounded-2xl bg-lavender-light/40 border border-lavender text-secondary-text">
                    <p className="text-xs font-ui">No appointments on this day</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[...selectedApts]
                      .sort((a, b) => (a.time as string).localeCompare(b.time as string))
                      .map(apt => (
                        <div key={apt.id as string} className="p-3.5 rounded-xl border border-ice-silver bg-ivory/70">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-ui font-bold text-aubergine">{apt.time as string}</span>
                            <StatusBadge status={apt.status as string} size="sm" />
                          </div>
                          <p className="text-xs font-ui font-semibold text-main-text">{apt.student_name as string}</p>
                          <div className="flex items-center gap-1.5 text-xs text-secondary-text mt-1">
                            {typeIcon[apt.type as string]}
                            <span className="capitalize">
                              {(apt.type as string).replace('-', ' ')} · {apt.duration as number} min
                            </span>
                          </div>
                          {Boolean(apt.location) && (
                            <p className="text-[11px] text-mocha mt-0.5">{String(apt.location)}</p>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {selectedDayRule && (
                <div className="mt-6 pt-5 border-t border-ice-silver">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs font-ui font-bold text-aubergine">
                      {selectedDayRule.day_name} Quick Availability
                    </p>
                    <span className="text-[11px] font-ui text-secondary-text">{availability?.timezone}</span>
                  </div>
                  {!selectedDayRule.is_active ? (
                    <p className="text-xs text-secondary-text">
                      {selectedDayRule.day_name} is currently set to Inactive below.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {selectedDayRule.periods.map(slot => (
                        <label key={slot.period} className="flex items-center justify-between cursor-pointer">
                          <span className="text-xs font-ui text-secondary-text">
                            {PERIOD_TITLE[slot.period]} ({slot.start_time}–{slot.end_time})
                          </span>
                          <div className="relative">
                            <input
                              type="checkbox"
                              aria-label={`Quick toggle ${selectedDayRule.day_name} ${slot.period}`}
                              className="sr-only peer"
                              checked={slot.is_enabled}
                              disabled={togglingPeriod === slot.period}
                              onChange={e => handleQuickToggle(slot.period, e.target.checked)}
                            />
                            <div className="w-8 h-4 bg-ice-silver rounded-full peer-checked:bg-aubergine transition-colors" />
                            <div className="absolute top-0.5 left-0.5 w-3 h-3 bg-white rounded-full transition-transform peer-checked:translate-x-4" />
                          </div>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {availability && (
            <AvailabilityManager availability={availability} onChange={setAvailability} />
          )}
        </>
      )}
    </div>
  );
};
