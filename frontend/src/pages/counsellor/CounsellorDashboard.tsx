import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Calendar, CheckCircle, Clock, MessageSquare, ArrowRight } from 'lucide-react';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { appointmentService } from '../../services/appointmentService';
import { getApiErrorMessage } from '../../services/apiClient';
import { format, parseISO } from 'date-fns';

export const CounsellorDashboard: React.FC = () => {
  const { user } = useAuthStore();

  const { data: dash, isLoading, error, refetch } = useApi(
    () => counsellorService.getDashboard(), [user?.id]
  );

  const { data: pendingData, refetch: refetchPending } = useApi(
    () => counsellorService.getSessions({ apt_status: 'pending', page_size: 20 }), [user?.id]
  );

  const handleAccept = async (id: string) => {
    try {
      await appointmentService.updateStatus(id, 'confirmed');
      toast.success('Request accepted', 'The appointment has been confirmed.');
      refetch();
      refetchPending();
    } catch (err: unknown) {
      toast.error('Failed to accept', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  const handleDecline = async (id: string) => {
    try {
      await appointmentService.updateStatus(id, 'cancelled');
      toast.info('Request declined', 'The appointment has been cancelled.');
      refetch();
      refetchPending();
    } catch (err: unknown) {
      toast.error('Failed to decline', getApiErrorMessage(err, 'Please try again.'));
    }
  };

  if (isLoading) return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-heading font-bold text-main-text">Dashboard</h1></div>
      <LoadingSkeleton rows={5} />
    </div>
  );
  if (error) return (
    <div>
      <div className="mb-6"><h1 className="text-2xl font-heading font-bold text-main-text">Dashboard</h1></div>
      <ApiErrorState error={error} onRetry={refetch} />
    </div>
  );

  const stats    = dash?.stats ?? {};
  const schedule = (dash?.today_schedule ?? []) as Record<string, unknown>[];
  const pendingList = (pendingData?.items ?? schedule.filter((a: Record<string, unknown>) => a.status === 'pending')) as Record<string, unknown>[];

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-heading font-bold text-main-text">
          {greeting}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p className="text-sm text-secondary-text mt-1">Here's your counselling overview for today</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Today's Sessions"  value={stats.today_appointments ?? 0} icon={<Calendar size={18} />}  color="primary" />
        <StatCard title="Pending Requests"  value={stats.pending_requests ?? 0}   icon={<Clock size={18} />}     color="warning" />
        <StatCard title="Completed"         value={stats.completed_sessions ?? 0} icon={<CheckCircle size={18} />} color="success" />
        <StatCard title="Active Chats"      value={stats.active_chats ?? 0}        icon={<MessageSquare size={18} />} color="teal" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Today's schedule */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-main-text">Today's Schedule</h3>
            <Link to="/counsellor/sessions" className="text-xs text-primary hover:underline flex items-center gap-1">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          {schedule.length === 0 ? (
            <p className="text-sm text-secondary-text text-center py-6">No appointments today</p>
          ) : (
            <div className="space-y-3">
              {schedule.map((apt: Record<string, unknown>) => (
                <div key={apt.id as string} className="flex items-center gap-3 p-3 rounded-lg bg-ivory border border-border">
                  <div className="w-9 h-9 bg-primary/10 rounded-full flex items-center justify-center text-primary text-xs font-bold flex-shrink-0">
                    {(apt.student_name as string).split(' ').map((n: string) => n[0]).join('').substring(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-main-text">{apt.student_name as string}</p>
                    <p className="text-xs text-secondary-text">
                      {apt.time as string} · <span className="capitalize">{(apt.type as string).replace('-', ' ')}</span>
                    </p>
                  </div>
                  <StatusBadge status={apt.status as string} size="sm" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending requests */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-main-text">Pending Requests</h3>
            <Link to="/counsellor/sessions" className="text-xs text-primary hover:underline">Manage</Link>
          </div>
          {pendingList.length === 0 ? (
            <p className="text-sm text-secondary-text text-center py-6">No pending requests</p>
          ) : (
            <div className="space-y-3">
              {pendingList.map(apt => (
                <div key={apt.id as string} className="p-3 rounded-lg bg-warning/5 border border-warning/20">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold text-main-text">{apt.student_name as string}</p>
                    <StatusBadge status="pending" size="sm" />
                  </div>
                  <p className="text-xs text-secondary-text">
                    {format(parseISO(apt.date as string), 'MMM d, yyyy')} · {apt.time as string} · {(apt.type as string).replace('-', ' ')}
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button className="btn-primary btn-sm flex-1" onClick={() => handleAccept(apt.id as string)}>Accept</button>
                    <button className="btn-sm flex-1 border border-error text-error hover:bg-error hover:text-white btn" onClick={() => handleDecline(apt.id as string)}>Decline</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="card p-5">
          <h3 className="font-heading font-semibold text-main-text mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'View Sessions',   icon: Calendar,     to: '/counsellor/sessions' },
              { label: 'Chat Workspace',  icon: MessageSquare,to: '/counsellor/chat' },
              { label: 'My Calendar',     icon: Calendar,     to: '/counsellor/calendar' },
              { label: 'My Profile',      icon: Users,        to: '/counsellor/profile' },
            ].map(a => (
              <Link key={a.label} to={a.to}
                className="flex items-center gap-2.5 p-3 rounded-lg border border-border text-sm text-secondary-text hover:border-primary/30 hover:bg-mint/50 hover:text-primary transition-all">
                <a.icon size={16} />{a.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
