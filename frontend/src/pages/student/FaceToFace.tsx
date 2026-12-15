import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Phone, Clock, Users, Calendar } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { FormInput, FormSelect } from '../../components/forms/FormInput';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { toast } from '../../store/toastStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService, type AvailableSlotsResponse } from '../../services/counsellorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Counsellor, CampusLocation } from '../../types';

export const FaceToFace: React.FC = () => {
  const [bookingModal, setBookingModal] = useState(false);
  const [selectedCounsellorId, setSelectedCounsellorId] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [slotsData, setSlotsData] = useState<AvailableSlotsResponse | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const { data: counsellors = [], isLoading: loadingC, error: errC, refetch: refetchC } =
    useApi<Counsellor[]>(() => counsellorService.listAll(), []);

  const { data: locations = [], isLoading: loadingL, error: errL, refetch: refetchL } =
    useApi<CampusLocation[]>(() => counsellorService.getLocations(), []);

  const fetchSlots = useCallback(async (cId: string, dateStr: string) => {
    if (!cId || !dateStr) {
      setSlotsData(null);
      setSlotsError(null);
      return;
    }
    setLoadingSlots(true);
    setSlotsError(null);
    try {
      const res = await counsellorService.getAvailableSlots(cId, dateStr, 'face-to-face');
      setSlotsData(res);
      setSelectedTime(prev => (res.slots.some(s => s.time === prev) ? prev : ''));
    } catch (err: unknown) {
      setSlotsData(null);
      setSlotsError(getApiErrorMessage(err, 'Failed to load available slots.'));
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    if (bookingModal && selectedCounsellorId && selectedDate) {
      fetchSlots(selectedCounsellorId, selectedDate);
    } else {
      setSlotsData(null);
      setSelectedTime('');
    }
  }, [bookingModal, selectedCounsellorId, selectedDate, fetchSlots]);

  const openModalForCounsellor = (counsellorId = '') => {
    setSelectedCounsellorId(counsellorId);
    setSelectedDate('');
    setSelectedTime('');
    setNotes('');
    setBookingError(null);
    setSlotsData(null);
    setBookingModal(true);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCounsellorId || !selectedDate || !selectedTime) return;
    setIsSubmitting(true);
    setBookingError(null);
    try {
      await appointmentService.book({
        counsellor_id: Number(selectedCounsellorId),
        appointment_type: 'face-to-face',
        date: selectedDate,
        time: selectedTime,
        notes: notes.trim() || undefined,
      });
      setBookingModal(false);
      setSelectedDate('');
      setSelectedTime('');
      setNotes('');
      toast.success('Appointment requested', "Your request has been sent. You'll receive confirmation shortly.");
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'This slot is no longer available. Please choose another.');
      setBookingError(msg);
      toast.error('Booking failed', msg);
      await fetchSlots(selectedCounsellorId, selectedDate);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingC || loadingL) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Face-to-Face Counselling</h1></div>
        <LoadingSkeleton rows={3} />
      </div>
    );
  }

  if (errC || errL) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">Face-to-Face Counselling</h1></div>
        <ApiErrorState error={errC ?? errL ?? 'Failed to load'} onRetry={() => { refetchC(); refetchL(); }} />
      </div>
    );
  }

  const todayIso = new Date().toISOString().split('T')[0];

  return (
    <div className="space-y-8">
      <div className="page-header mb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Face-to-Face Counselling</h1>
          <p className="page-subtitle">Schedule private in-person sessions at campus wellbeing centres</p>
        </div>
        <button className="btn-marigold btn-sm rounded-full self-start sm:self-auto" onClick={() => openModalForCounsellor('')}>
          <Calendar size={15} /> Book Appointment
        </button>
      </div>

      {/* Campus Locations */}
      <section>
        <h2 className="text-lg font-heading font-bold text-aubergine mb-4">Campus Wellbeing Locations</h2>
        <div className="grid md:grid-cols-3 gap-5">
          {(locations as CampusLocation[]).map(loc => (
            <TiltCard key={loc.id} className="card p-5 bg-white">
              <div className="w-10 h-10 bg-lavender rounded-xl flex items-center justify-center mb-3.5 text-aubergine">
                <MapPin size={18} />
              </div>
              <h3 className="text-base font-heading font-bold text-aubergine mb-2">{loc.name}</h3>
              <div className="space-y-2 text-xs text-secondary-text">
                <div className="flex items-start gap-2">
                  <MapPin size={13} className="flex-shrink-0 mt-0.5 text-mocha" />
                  <span>{loc.building}, {loc.floor}, {loc.room}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={13} className="text-mocha" />
                  <span>{loc.hours}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone size={13} className="text-mocha" />
                  <span>{loc.phone}</span>
                </div>
                <div className="flex items-start gap-2 pt-1 border-t border-ice-silver/60">
                  <Users size={13} className="flex-shrink-0 mt-0.5 text-aubergine" />
                  <span className="text-main-text font-medium">{loc.counsellors.join(', ')}</span>
                </div>
              </div>
            </TiltCard>
          ))}
        </div>
      </section>

      {/* Counsellors */}
      <section>
        <h2 className="text-lg font-heading font-bold text-aubergine mb-4">Campus Counsellors</h2>
        <div className="grid md:grid-cols-2 gap-5">
          {counsellors.map(c => {
            const initials = c.name.split(' ').map(n => n[0]).join('').substring(0, 2);
            return (
              <TiltCard key={c.id} className="card p-6 bg-white">
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-aubergine to-aubergine-700 rounded-2xl flex items-center justify-center text-marigold text-lg font-ui font-bold flex-shrink-0 shadow-sm">
                    {initials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-heading font-bold text-aubergine truncate">{c.name}</h3>
                      <StatusBadge status={c.availabilityStatus} size="sm" />
                    </div>
                    <p className="text-xs font-ui font-semibold text-mocha mt-0.5">{c.title}</p>
                    <p className="text-xs text-secondary-text mt-1">{c.experience} years experience · {c.location}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2.5">
                      {c.specialisations.slice(0, 3).map(s => (
                        <span key={s} className="text-[11px] font-ui bg-lavender-light text-aubergine px-2 py-0.5 rounded-full">
                          {s}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-secondary-text mt-2.5 line-clamp-2 leading-relaxed">{c.bio}</p>
                    <button
                      className="btn-primary btn-sm mt-4 rounded-xl"
                      onClick={() => openModalForCounsellor(c.id)}
                    >
                      <Calendar size={14} /> Request Appointment
                    </button>
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      </section>

      {/* Booking Modal */}
      <Modal isOpen={bookingModal} onClose={() => setBookingModal(false)} title="Book Face-to-Face Appointment" size="lg">
        <form onSubmit={onSubmit} className="p-6 space-y-4">
          <FormSelect
            label="Select Counsellor"
            value={selectedCounsellorId}
            onChange={e => {
              setSelectedCounsellorId(e.target.value);
              setBookingError(null);
            }}
            options={counsellors.map(c => ({ value: c.id, label: c.name }))}
            placeholder="Choose a counsellor"
            required
          />
          <FormInput
            label="Preferred Date"
            type="date"
            min={todayIso}
            value={selectedDate}
            onChange={e => {
              setSelectedDate(e.target.value);
              setBookingError(null);
            }}
            required
          />

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="form-label mb-0">Available Time Slots</label>
              {slotsData && (
                <span className="text-[11px] text-secondary-text">
                  Timezone: {slotsData.timezone} ({slotsData.duration_minutes} min)
                </span>
              )}
            </div>

            {!selectedCounsellorId || !selectedDate ? (
              <div className="p-3.5 rounded-xl bg-lavender-light/60 border border-lavender text-xs text-secondary-text">
                Select a counsellor and date to view available appointment slots.
              </div>
            ) : loadingSlots ? (
              <div className="p-3.5 rounded-xl bg-lavender-light/60 border border-lavender text-xs text-secondary-text">
                Loading available slots…
              </div>
            ) : slotsError ? (
              <div className="p-3.5 rounded-xl bg-error/10 border border-error/20 text-xs text-error flex items-center justify-between gap-2">
                <span>{slotsError}</span>
                <button
                  type="button"
                  onClick={() => fetchSlots(selectedCounsellorId, selectedDate)}
                  className="underline font-semibold"
                >
                  Retry
                </button>
              </div>
            ) : !slotsData || slotsData.slots.length === 0 ? (
              <div className="p-3.5 rounded-xl bg-lavender-light/60 border border-lavender text-xs text-secondary-text">
                {slotsData?.unavailable_reason || 'No available appointment slots for this date. Please select another day.'}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto p-1">
                {slotsData.slots.map(slot => {
                  const isChosen = selectedTime === slot.time;
                  return (
                    <button
                      key={slot.time}
                      type="button"
                      data-slot={slot.time}
                      onClick={() => {
                        setSelectedTime(slot.time);
                        setBookingError(null);
                      }}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-ui font-semibold text-center transition-all ${
                        isChosen
                          ? 'bg-aubergine text-white border-aubergine shadow-sm'
                          : 'bg-white text-aubergine border-ice-silver hover:border-aubergine/40 hover:bg-lavender-light'
                      }`}
                    >
                      <div>{slot.time}</div>
                      <div className={`text-[10px] capitalize ${isChosen ? 'text-marigold' : 'text-secondary-text'}`}>
                        {slot.period}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {bookingError && (
            <div className="p-3.5 rounded-xl bg-error/10 border border-error/25 text-xs text-error">
              {bookingError}
            </div>
          )}

          <div>
            <label className="form-label">Brief Notes (optional)</label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Let the counsellor know what you'd like to discuss…"
              className="form-input"
            />
          </div>
          <div className="bg-lavender-light/70 border border-lavender rounded-xl p-3.5 text-xs text-secondary-text">
            Your appointment request will be reviewed and confirmed within 1 working day. All sessions are confidential.
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setBookingModal(false)} className="btn-ghost flex-1">Cancel</button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedCounsellorId || !selectedDate || !selectedTime}
              className="btn-marigold flex-1"
            >
              {isSubmitting ? 'Submitting…' : 'Request Appointment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
