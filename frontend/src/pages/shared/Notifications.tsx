import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Calendar, Award, Activity, Settings, Clock, Trash2, RefreshCw } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNotificationStore } from '../../store/notificationStore';
import { useAuthStore } from '../../store/authStore';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { toast } from '../../store/toastStore';
import { formatNotificationDate, getSafeNotificationActionUrl } from '../../utils/notifications';
import type { Notification, NotificationCategory } from '../../types';

const catIcon: Record<NotificationCategory, React.ReactNode> = {
  appointment: <Calendar size={16} />,
  workshop: <Award size={16} />,
  training: <Award size={16} />,
  system: <Settings size={16} />,
  reminder: <Clock size={16} />,
  activity: <Activity size={16} />,
};

const catColor: Record<NotificationCategory, string> = {
  appointment: 'bg-lavender text-aubergine',
  workshop: 'bg-mocha-soft text-mocha',
  training: 'bg-marigold-100 text-marigold-800',
  system: 'bg-platinum text-secondary-text',
  reminder: 'bg-marigold-100 text-marigold-800',
  activity: 'bg-success/10 text-success',
};

export const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    getUnreadCount,
    fetchNotifications,
    isLoading,
    isMarkingAllRead,
    deletingIds,
    error,
  } = useNotificationStore();

  useEffect(() => {
    if (user?.id) {
      fetchNotifications(user.id);
    }
  }, [user?.id, fetchNotifications]);

  if (!user) return null;

  const notifications = getUserNotifications(user.id);
  const unreadCount = getUnreadCount(user.id);

  const handleMarkAllRead = async () => {
    if (isMarkingAllRead) return;
    const ok = await markAllAsRead(user.id);
    if (ok) {
      toast.success('Marked all as read', 'All notifications have been marked as read.');
    } else {
      toast.error(
        'Failed to mark all as read',
        useNotificationStore.getState().error ?? 'Please try again.'
      );
    }
  };

  const handleCardClick = async (n: Notification) => {
    if (!n.isRead) {
      const ok = await markAsRead(n.id);
      if (!ok) {
        const msg = useNotificationStore.getState().error;
        if (msg) toast.error('Action failed', msg);
      }
    }
    const safeUrl = getSafeNotificationActionUrl(n.actionUrl);
    if (safeUrl) {
      navigate(safeUrl);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const ok = await deleteNotification(id);
    if (ok) {
      toast.success('Deleted', 'Notification removed.');
    } else {
      toast.error(
        'Delete failed',
        useNotificationStore.getState().error ?? 'Could not delete notification.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="page-header mb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Notifications</h1>
          <p className="page-subtitle">
            {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : "You're all caught up"}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            disabled={isMarkingAllRead}
            className="btn-secondary btn-sm rounded-full self-start sm:self-auto disabled:opacity-50"
          >
            <CheckCheck size={15} /> {isMarkingAllRead ? 'Marking…' : 'Mark all as read'}
          </button>
        )}
      </div>

      {error && notifications.length > 0 && (
        <div className="card p-4 bg-error/5 border border-error/20 flex items-center justify-between gap-4">
          <p className="text-sm text-error font-medium">{error}</p>
          <button
            type="button"
            onClick={() => fetchNotifications(user.id)}
            className="btn-secondary btn-sm flex-shrink-0"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      )}

      {isLoading && notifications.length === 0 ? (
        <LoadingSkeleton rows={5} />
      ) : error && notifications.length === 0 ? (
        <ApiErrorState error={error} onRetry={() => fetchNotifications(user.id)} className="bg-white" />
      ) : notifications.length === 0 ? (
        <div className="card bg-white">
          <EmptyState
            icon={<Bell size={28} />}
            title="No notifications"
            description="You'll see appointment reminders, workshop announcements, and activity updates here."
          />
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n, idx) => {
            const isDeleting = deletingIds.includes(n.id);
            const iconColor = catColor[n.category] ?? catColor.system;
            const iconNode = catIcon[n.category] ?? catIcon.system;
            return (
              <motion.div
                key={n.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                onClick={() => handleCardClick(n)}
                className={`card-hover p-5 cursor-pointer transition-all ${
                  !n.isRead
                    ? 'border-marigold/60 bg-lavender-light/40'
                    : 'bg-white'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${iconColor}`}>
                    {iconNode}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-3">
                      <p className={`text-sm font-ui ${!n.isRead ? 'font-bold text-aubergine' : 'font-semibold text-main-text'}`}>
                        {n.title}
                      </p>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {!n.isRead && <span className="w-2.5 h-2.5 bg-marigold rounded-full" />}
                        <span className="text-xs font-ui text-secondary-text whitespace-nowrap">
                          {formatNotificationDate(n.createdAt)}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleDelete(e, n.id)}
                          disabled={isDeleting}
                          aria-label="Delete notification"
                          title="Delete notification"
                          className="p-1.5 rounded-lg text-secondary-text hover:text-error hover:bg-error/10 transition-colors disabled:opacity-50"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-secondary-text mt-1 leading-relaxed">{n.message}</p>
                    <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-ivory border border-ice-silver text-[11px] font-ui text-secondary-text capitalize">
                      {n.category.replace('-', ' ')}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};
