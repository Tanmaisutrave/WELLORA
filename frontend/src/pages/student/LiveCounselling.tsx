import React, { useState } from 'react';
import { Video, Clock, Star, Phone, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { toast } from '../../store/toastStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Counsellor } from '../../types';

const statusDot: Record<string, string> = {
  available: 'bg-success',
  busy: 'bg-marigold',
  offline: 'bg-secondary-text/40',
};

export const LiveCounselling: React.FC = () => {
  const [requestModal, setRequestModal] = useState(false);
  const [selectedCounsellor, setSelectedCounsellor] = useState<Counsellor | null>(null);
  const [requested, setRequested] = useState<string[]>([]);

  const { data: counsellors = [], isLoading, error, refetch } =
    useApi<Counsellor[]>(() => counsellorService.getAvailable(), []);

  const available = counsellors.filter(c => c.availabilityStatus === 'available');
  const others = counsellors.filter(c => c.availabilityStatus !== 'available');

  const confirmRequest = async () => {
    if (!selectedCounsellor) return;
    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const time = now.toISOString().slice(11, 16);
      await appointmentService.book({
        counsellor_id: Number(selectedCounsellor.id),
        appointment_type: 'live',
        date: today,
        time,
      });
      setRequested(prev => [...prev, selectedCounsellor.id]);
      toast.success('Session requested', "The counsellor has been notified. You'll be connected shortly.");
      void useNotificationStore.getState().fetchNotifications();
    } catch (err: unknown) {
      toast.error('Request failed', getApiErrorMessage(err, 'Please try again.'));
    }
    setRequestModal(false);
  };

  if (isLoading) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">24×7 Live Counselling</h1></div>
        <LoadingSkeleton rows={3} />
      </div>
    );
  }
  if (error) {
    return (
      <div>
        <div className="page-header"><h1 className="page-title">24×7 Live Counselling</h1></div>
        <ApiErrorState error={error} onRetry={refetch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="page-header mb-0">
        <h1 className="page-title">24×7 Live Counselling</h1>
        <p className="page-subtitle">Connect immediately with an available campus counsellor</p>
      </div>

      <div className="bg-lavender-light/80 border border-lavender rounded-2xl p-4 flex items-start gap-3">
        <AlertCircle size={18} className="text-aubergine flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-ui font-bold text-aubergine">Live Session Notice</p>
          <p className="text-xs text-secondary-text mt-0.5 leading-relaxed">
            Session availability depends on current counsellor schedules. For genuine mental health crises, please contact your local emergency services or the university helpline directly.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Available Now', value: available.length, color: 'text-success' },
          { label: 'Total Counsellors', value: counsellors.length, color: 'text-aubergine' },
          { label: 'Total Sessions', value: counsellors.reduce((sum, c) => sum + (c.totalSessions ?? 0), 0), color: 'text-aubergine' },
          {
            label: 'Avg. Rating',
            value: counsellors.length > 0 ? `${(counsellors.reduce((sum, c) => sum + (c.rating ?? 0), 0) / counsellors.length).toFixed(1)} ★` : '—',
            color: 'text-marigold-700',
          },
        ].map(s => (
          <TiltCard key={s.label} maxTilt={4} className="card p-5 bg-white text-center">
            <p className={`text-2xl font-heading font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs font-ui text-secondary-text mt-1">{s.label}</p>
          </TiltCard>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-heading font-bold text-aubergine mb-4">
          Available Now ({available.length})
        </h2>
        {available.length === 0 ? (
          <div className="card p-10 text-center bg-white">
            <Clock size={30} className="text-aubergine/40 mx-auto mb-2" />
            <p className="font-heading text-lg font-bold text-aubergine">No counsellors available right now</p>
            <p className="text-sm text-secondary-text mt-1">Please try again shortly or book a scheduled session.</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {available.map(c => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
                <TiltCard className="card p-6 bg-white">
                  <div className="flex items-start gap-4">
                    <div className="relative flex-shrink-0">
                      <div className="w-14 h-14 bg-gradient-to-br from-aubergine to-aubergine-700 rounded-2xl flex items-center justify-center text-marigold text-lg font-ui font-bold shadow-sm">
                        {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 ${statusDot[c.availabilityStatus]} rounded-full border-2 border-white`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-heading font-bold text-aubergine truncate">{c.name}</h3>
                        <StatusBadge status={c.availabilityStatus} size="sm" />
                      </div>
                      <p className="text-xs font-ui font-medium text-mocha mt-0.5">{c.title}</p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <Star size={12} className="text-marigold fill-marigold" />
                        <span className="text-xs font-ui font-bold text-aubergine">{c.rating}</span>
                        <span className="text-xs text-secondary-text">· {c.totalSessions} sessions</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {c.specialisations.slice(0, 3).map(s => (
                          <span key={s} className="text-[11px] font-ui bg-lavender-light text-aubergine px-2 py-0.5 rounded-full">
                            {s}
                          </span>
                        ))}
                      </div>
                      <button
                        onClick={() => { setSelectedCounsellor(c); setRequestModal(true); }}
                        disabled={requested.includes(c.id)}
                        className="btn-marigold btn-sm w-full mt-4 rounded-xl"
                      >
                        <Video size={14} />
                        {requested.includes(c.id) ? 'Requested' : 'Request Session'}
                      </button>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {others.length > 0 && (
        <div>
          <h2 className="text-lg font-heading font-bold text-aubergine mb-4">Other Counsellors</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {others.map(c => (
              <div key={c.id} className="card p-5 bg-white/80 opacity-80">
                <div className="flex items-start gap-3.5">
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 bg-lavender rounded-2xl flex items-center justify-center text-aubergine text-sm font-ui font-bold">
                      {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 ${statusDot[c.availabilityStatus]} rounded-full border-2 border-white`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-heading font-bold text-sm text-aubergine">{c.name}</h3>
                      <StatusBadge status={c.availabilityStatus} size="sm" />
                    </div>
                    <p className="text-xs text-secondary-text mt-0.5">{c.title}</p>
                    <p className="text-xs text-secondary-text mt-1">
                      {c.availabilityStatus === 'busy' ? 'Currently in a session' : 'Not available today'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal isOpen={requestModal} onClose={() => setRequestModal(false)} title="Request Live Session">
        <div className="p-6">
          {selectedCounsellor && (
            <>
              <div className="flex items-center gap-3.5 mb-4">
                <div className="w-12 h-12 bg-aubergine rounded-2xl flex items-center justify-center text-marigold font-ui font-bold">
                  {selectedCounsellor.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div>
                  <p className="font-heading font-bold text-aubergine">{selectedCounsellor.name}</p>
                  <p className="text-xs text-secondary-text">{selectedCounsellor.title}</p>
                </div>
              </div>
              <p className="text-sm text-secondary-text mb-4 leading-relaxed">
                You&apos;re about to request an immediate live counselling session with {selectedCounsellor.name}. The session will begin once they accept your request.
              </p>
              <div className="bg-marigold-50 border border-marigold-200 rounded-xl p-3.5 mb-5">
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-marigold-700" />
                  <p className="text-xs text-secondary-text">Video integration coming soon. The counsellor will contact you via chat.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setRequestModal(false)} className="btn-ghost flex-1">Cancel</button>
                <button onClick={confirmRequest} className="btn-marigold flex-1">
                  <Video size={15} /> Confirm Request
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};
