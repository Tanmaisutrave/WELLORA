import React, { useState } from 'react';
import { Video, Clock, Star, Phone, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Modal } from '../../components/common/Modal';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiErrorMessage } from '../../services/apiClient';
import type { Counsellor } from '../../types';

const statusDot: Record<string, string> = {
  available: 'bg-success',
  busy: 'bg-warning',
  offline: 'bg-secondary-text/40',
};

export const LiveCounselling: React.FC = () => {
  const [requestModal, setRequestModal] = useState(false);
  const [selectedCounsellor, setSelectedCounsellor] = useState<Counsellor | null>(null);
  const [requested, setRequested] = useState<string[]>([]);

  const { data: counsellors = [], isLoading, error, refetch } =
    useApi<Counsellor[]>(() => counsellorService.getAvailable(), []);

  const available = counsellors.filter(c => c.availabilityStatus === 'available');
  const others    = counsellors.filter(c => c.availabilityStatus !== 'available');

  const confirmRequest = async () => {
    if (!selectedCounsellor) return;
    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const time  = now.toISOString().slice(11, 16);
      await appointmentService.book({
        counsellor_id: Number(selectedCounsellor.id),
        appointment_type: 'live',
        date: today,
        time,
      });
      setRequested(prev => [...prev, selectedCounsellor.id]);
      toast.success('Session requested', "The counsellor has been notified. You'll be connected shortly.");
    } catch (err: unknown) {
      toast.error('Request failed', getApiErrorMessage(err, 'Please try again.'));
    }
    setRequestModal(false);
  };

  if (isLoading) return (
    <div>
      <div className="page-header"><h1 className="page-title">24×7 Live Counselling</h1></div>
      <LoadingSkeleton rows={3} />
    </div>
  );
  if (error) return (
    <div>
      <div className="page-header"><h1 className="page-title">24×7 Live Counselling</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">24×7 Live Counselling</h1>
        <p className="page-subtitle">Connect immediately with an available counsellor</p>
      </div>

      <div className="bg-primary/5 border border-primary/15 rounded-lg p-4 mb-6 flex items-start gap-3">
        <AlertCircle size={18} className="text-primary flex-shrink-0 mt-0.5" />
        <div>
          <p className="text-sm font-semibold text-primary">Live Session Notice</p>
          <p className="text-xs text-secondary-text mt-0.5">
            Session availability depends on current counsellor schedules. For genuine mental health crises, please contact your local emergency services or the university counselling helpline directly.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Available Now',     value: available.length, color: 'text-success' },
          { label: 'Total Counsellors', value: counsellors.length, color: 'text-primary' },
          { label: 'Total Sessions',    value: counsellors.reduce((sum, c) => sum + (c.totalSessions ?? 0), 0), color: 'text-primary' },
          { label: 'Avg. Rating',       value: counsellors.length > 0 ? `${(counsellors.reduce((sum, c) => sum + (c.rating ?? 0), 0) / counsellors.length).toFixed(1)} ★` : '—', color: 'text-success' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className={`text-xl font-heading font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-secondary-text mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="mb-8">
        <h2 className="text-base font-heading font-semibold text-main-text mb-4">Available Now ({available.length})</h2>
        {available.length === 0 ? (
          <div className="card p-8 text-center">
            <Clock size={28} className="text-secondary-text mx-auto mb-2" />
            <p className="font-semibold text-main-text">No counsellors available right now</p>
            <p className="text-sm text-secondary-text mt-1">Please try again shortly or book a scheduled session</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {available.map(c => (
              <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card p-5">
                <div className="flex items-start gap-4">
                  <div className="relative flex-shrink-0">
                    <div className="w-14 h-14 bg-primary rounded-full flex items-center justify-center text-white text-lg font-bold">
                      {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </div>
                    <div className={`absolute bottom-0 right-0 w-3.5 h-3.5 ${statusDot[c.availabilityStatus]} rounded-full border-2 border-white`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-heading font-semibold text-main-text">{c.name}</h4>
                      <StatusBadge status={c.availabilityStatus} size="sm" />
                    </div>
                    <p className="text-xs text-teal mt-0.5">{c.title}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star size={11} className="text-warning fill-warning" />
                      <span className="text-xs font-medium text-main-text">{c.rating}</span>
                      <span className="text-xs text-secondary-text">· {c.totalSessions} sessions</span>
                    </div>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {c.specialisations.slice(0, 3).map(s => (
                        <span key={s} className="text-[10px] bg-mint text-primary px-1.5 py-0.5 rounded">{s}</span>
                      ))}
                    </div>
                    <button onClick={() => { setSelectedCounsellor(c); setRequestModal(true); }}
                      disabled={requested.includes(c.id)}
                      className="btn-primary btn-sm flex-1 mt-4 w-full">
                      <Video size={14} />
                      {requested.includes(c.id) ? 'Requested' : 'Request Session'}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {others.length > 0 && (
        <div>
          <h2 className="text-base font-heading font-semibold text-main-text mb-4">Other Counsellors</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {others.map(c => (
              <div key={c.id} className="card p-4 opacity-75">
                <div className="flex items-start gap-3">
                  <div className="relative flex-shrink-0">
                    <div className="w-12 h-12 bg-secondary-text/20 rounded-full flex items-center justify-center text-secondary-text text-sm font-bold">
                      {c.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                    </div>
                    <div className={`absolute bottom-0 right-0 w-3 h-3 ${statusDot[c.availabilityStatus]} rounded-full border-2 border-white`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold text-sm text-main-text">{c.name}</h4>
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
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center text-white font-bold">
                  {selectedCounsellor.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
                </div>
                <div>
                  <p className="font-semibold text-main-text">{selectedCounsellor.name}</p>
                  <p className="text-xs text-secondary-text">{selectedCounsellor.title}</p>
                </div>
              </div>
              <p className="text-sm text-secondary-text mb-4">
                You're about to request an immediate live counselling session with {selectedCounsellor.name}. The session will begin once they accept your request.
              </p>
              <div className="bg-warning/5 border border-warning/20 rounded-lg p-3 mb-5">
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-warning" />
                  <p className="text-xs text-secondary-text">Video integration coming soon. The counsellor will contact you via chat.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setRequestModal(false)} className="btn-ghost flex-1">Cancel</button>
                <button onClick={confirmRequest} className="btn-primary flex-1">
                  <Video size={15} />Confirm Request
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
};
