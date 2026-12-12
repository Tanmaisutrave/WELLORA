import React, { useState, useEffect, useCallback } from 'react';
import { MapPin, Phone, Clock, Users, Calendar } from 'lucide-react';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { FormInput, FormSelect } from '../../components/forms/FormInput';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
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
    } catch (err: unknown) {
      const msg = getApiErrorMessage(err, 'This slot is no longer available. Please choose another.');
      setBookingError(msg);
      toast.error('Booking failed', msg);
      // Re-fetch live slots so any newly claimed slot disappears immediately
      await fetchSlots(selectedCounsellorId, selectedDate);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingC || loadingL) return (
    <div>
      <div className="page-header"><h1 className="page-title">Face-to-Face Counselling</h1></div>
      <LoadingSkeleton rows={3} />
    </div>
  );

  if (errC || errL) return (
    <div>
      <div className="page-header"><h1 className="page-title">Face-to-Face Counselling</h1></div>
      <ApiErrorState error={errC ?? errL ?? 'Failed to load'} onRetry={() => { refetchC(); refetchL(); }} />
    </div>
  );

  const todayIso = new Date().toISOString().split('T')[0];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Face-to-Face Counselling</h1>
        <p className="page-subtitle">In-person appointments at campus wellbeing centres</p>
      </div>

      {/* Locations */}
      <section className="mb-8">
        <h2 className="text-base font-heading font-semibold text-main-text mb-4">Campus Locations</h2>
        <div className="grid md:grid-cols-3 gap-4">
          {(locations as CampusLocation[]).map(loc => (
            <div key={loc.id} className="card p-5">
              <div className="w-10 h-10 bg-mint rounded-lg flex items-center justify-center mb-3">
                <MapPin size={18} className="text-primary" />
              </div>
              <h4 className="font-heading font-semibold text-main-text mb-1">{loc.name}</h4>
              <div className="space-y-1.5 mt-2">
                <div className="flex items-start gap-2 text-xs text-secondary-text">
                  <MapPin size={12} className="flex-shrink-0 mt-0.5" />
                  <span>{loc.building}, {loc.floor}, {loc.room}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-secondary-text">
                  <Clock size={12} /><span>{loc.hours}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-secondary-text">
                  <Phone size={12} /><span>{loc.phone}</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-secondary-text">
                  <Users size={12} className="flex-shrink-0 mt-0.5" />
                  <span>{loc.counsellors.join(', ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Counsellors */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-heading font-semibold text-main-text">Available Counsellors</h2>
          <button className="btn-primary btn-sm" onClick={() => openModalForCounsellor('')}>
            <Calendar size={15} />Book Appointment
          </button>
        </div>
        <div className="grid md:grid-cols-2 gap-5">
          {counsellors.map(c => (
            <div key={c.id} className="card p-5">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 bg-primary rounded-full flex items-center justify-center text-white text-lg font-bold flex-shrink-0">
                  {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <h4 className="font-heading font-semibold text-main-text">{c.name}</h4>
                    <StatusBadge status={c.availabilityStatus} size="sm" />
                  </div>
                  <p className="text-xs text-teal mt-0.5">{c.title}</p>
                  <p className="text-xs text-secondary-text mt-1">{c.experience} years experience · {c.location}</p>
                  <div className="flex flex-wrap gap-1 mt-2">
                    {c.specialisations.slice(0, 3).map(s => (
                      <span key={s} className="text-[10px] bg-mint text-primary px-1.5 py-0.5 rounded">{s}</span>
                    ))}
                  </div>
                  <p className="text-xs text-secondary-text mt-2 line-clamp-2">{c.bio}</p>
                  <button className="btn-primary btn-sm mt-3"
                    onClick={() => openModalForCounsellor(c.id)}>
                    <Calendar size={14} />Request Appointment
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Booking modal */}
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
              <div className="p-3 rounded-lg bg-ivory border border-border text-xs text-secondary-text">
                Select a counsellor and date to view available appointment slots.
              </div>
            ) : loadingSlots ? (
              <div className="p-3 rounded-lg bg-ivory border border-border text-xs text-secondary-text">
                Loading available slots…
              </div>
            ) : slotsError ? (
              <div className="p-3 rounded-lg bg-error/10 border border-error/20 text-xs text-error flex items-center justify-between gap-2">
                <span>{slotsError}</span>
                <button
                  type="button"
                  onClick={() => fetchSlots(selectedCounsellorId, selectedDate)}
                  className="underline font-medium"
                >
                  Retry
                </button>
              </div>
            ) : !slotsData || slotsData.slots.length === 0 ? (
              <div className="p-3 rounded-lg bg-ivory border border-border text-xs text-secondary-text">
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
                      className={`px-2.5 py-2 rounded-lg border text-xs font-medium text-center transition-colors ${
                        isChosen
                          ? 'bg-primary text-white border-primary'
                          : 'bg-white text-main-text border-border hover:border-primary/40 hover:bg-mint/40'
                      }`}
                    >
                      <div>{slot.time}</div>
                      <div className={`text-[10px] capitalize ${isChosen ? 'text-white/80' : 'text-secondary-text'}`}>
                        {slot.period}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {bookingError && (
            <div className="p-3 rounded-lg bg-error/10 border border-error/25 text-xs text-error">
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
          <div className="bg-primary/5 rounded-lg p-3 text-xs text-secondary-text">
            Your appointment request will be reviewed and confirmed within 1 working day. All sessions are confidential.
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setBookingModal(false)} className="btn-ghost flex-1">Cancel</button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedCounsellorId || !selectedDate || !selectedTime}
              className="btn-primary flex-1"
            >
              {isSubmitting ? 'Submitting…' : 'Request Appointment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
