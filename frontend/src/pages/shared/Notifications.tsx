import React, { useEffect } from 'react';
import { Bell, CheckCheck, Calendar, Award, Activity, Settings, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { useNotificationStore } from '../../store/notificationStore';
import { useAuthStore } from '../../store/authStore';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { toast } from '../../store/toastStore';
import type { NotificationCategory } from '../../types';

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
  const { user } = useAuthStore();
  const { getUserNotifications, markAsRead, markAllAsRead, getUnreadCount, fetchNotifications, isLoading } =
    useNotificationStore();

  useEffect(() => {
    if (user) fetchNotifications(user.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  if (!user) return null;

  const notifications = getUserNotifications(user.id);
  const unreadCount = getUnreadCount(user.id);

  const handleMarkAllRead = () => {
    markAllAsRead(user.id);
    toast.success('Marked all as read', 'All notifications have been marked as read.');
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
          <button onClick={handleMarkAllRead} className="btn-secondary btn-sm rounded-full self-start sm:self-auto">
            <CheckCheck size={15} /> Mark all as read
          </button>
        )}
      </div>

      {isLoading ? (
        <LoadingSkeleton rows={5} />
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
          {notifications.map((n, idx) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
              onClick={() => markAsRead(n.id)}
              className={`card-hover p-5 cursor-pointer transition-all ${
                !n.isRead
                  ? 'border-marigold/60 bg-lavender-light/40'
                  : 'bg-white'
              }`}
            >
              <div className="flex items-start gap-3.5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${catColor[n.category]}`}>
                  {catIcon[n.category]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3">
                    <p className={`text-sm font-ui ${!n.isRead ? 'font-bold text-aubergine' : 'font-semibold text-main-text'}`}>
                      {n.title}
                    </p>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {!n.isRead && <span className="w-2.5 h-2.5 bg-marigold rounded-full" />}
                      <span className="text-xs font-ui text-secondary-text whitespace-nowrap">
                        {format(new Date(n.createdAt), 'MMM d, h:mm a')}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-secondary-text mt-1 leading-relaxed">{n.message}</p>
                  <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-ivory border border-ice-silver text-[11px] font-ui text-secondary-text capitalize">
                    {n.category.replace('-', ' ')}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};
