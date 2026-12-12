import React, { useEffect } from 'react';
import { Bell, CheckCheck, Calendar, Award, Activity, Settings, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { useNotificationStore } from '../../store/notificationStore';
import { useAuthStore } from '../../store/authStore';
import { EmptyState } from '../../components/common/EmptyState';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { toast } from '../../store/toastStore';
import type { NotificationCategory } from '../../types';

const catIcon: Record<NotificationCategory, React.ReactNode> = {
  appointment: <Calendar size={15} />, workshop: <Award size={15} />, training: <Award size={15} />,
  system: <Settings size={15} />, reminder: <Clock size={15} />, activity: <Activity size={15} />,
};
const catColor: Record<NotificationCategory, string> = {
  appointment: 'bg-primary/10 text-primary', workshop: 'bg-teal/10 text-teal',
  training: 'bg-warning/10 text-warning', system: 'bg-secondary-text/10 text-secondary-text',
  reminder: 'bg-warning/10 text-warning', activity: 'bg-success/10 text-success',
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
  const unreadCount   = getUnreadCount(user.id);

  const handleMarkAllRead = () => {
    markAllAsRead(user.id);
    toast.success('Marked all as read', 'All notifications have been marked as read.');
  };

  return (
    <div>
      <div className="page-header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="page-title">Notifications</h1>
            <p className="page-subtitle">
              {unreadCount > 0 ? `${unreadCount} unread notification${unreadCount !== 1 ? 's' : ''}` : "You're all caught up"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} className="btn-secondary btn-sm">
              <CheckCheck size={15} />Mark all as read
            </button>
          )}
        </div>
      </div>

      {isLoading ? <LoadingSkeleton rows={5} /> : notifications.length === 0 ? (
        <EmptyState icon={<Bell size={28} />} title="No notifications"
          description="You'll see appointment reminders, workshop announcements, and activity updates here." />
      ) : (
        <div className="space-y-2">
          {notifications.map(n => (
            <div key={n.id} onClick={() => markAsRead(n.id)}
              className={`card p-4 cursor-pointer transition-colors hover:border-primary/20 ${!n.isRead ? 'border-primary/20 bg-mint/10' : ''}`}>
              <div className="flex items-start gap-3">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${catColor[n.category]}`}>
                  {catIcon[n.category]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm font-semibold ${!n.isRead ? 'text-primary' : 'text-main-text'}`}>{n.title}</p>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {!n.isRead && <div className="w-2 h-2 bg-primary rounded-full" />}
                      <span className="text-xs text-secondary-text whitespace-nowrap">
                        {format(new Date(n.createdAt), 'MMM d, h:mm a')}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-secondary-text mt-0.5">{n.message}</p>
                  <span className="text-xs text-secondary-text capitalize mt-1 inline-block">{n.category.replace('-', ' ')}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
