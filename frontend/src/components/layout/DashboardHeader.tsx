import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, User, Settings, LogOut, Menu, CalendarDays } from 'lucide-react';
import { WelloraLogo } from '../common/WelloraLogo';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { toast } from '../../store/toastStore';
import { format } from 'date-fns';

interface DashboardHeaderProps {
  onMenuClick?: () => void;
  showMenuButton?: boolean;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  onMenuClick, showMenuButton = false,
}) => {
  const { user, logout } = useAuthStore();
  const {
    getUnreadCount, getUserNotifications, markAsRead, markAllAsRead, fetchNotifications,
  } = useNotificationStore();
  const navigate = useNavigate();
  const [showNotif, setShowNotif] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = user ? getUnreadCount(user.id) : 0;
  const notifications = user ? getUserNotifications(user.id).slice(0, 6) : [];

  useEffect(() => {
    if (user) fetchNotifications(user.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const settingsPath = user?.role === 'student'
    ? '/student/settings'
    : user?.role === 'counsellor'
    ? '/counsellor/settings'
    : '/admin/settings';

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotif(false);
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setShowProfile(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => {
    logout();
    toast.success('Signed out', 'You have been signed out successfully.');
    navigate('/');
  };

  const initials = user?.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase() ?? 'U';
  const roleBadge = user?.role === 'student' ? 'Student' : user?.role === 'counsellor' ? 'Counsellor' : 'Administrator';
  const todayLabel = format(new Date(), 'EEE, MMM d');

  return (
    <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-ice-silver/80 h-16 flex items-center px-4 md:px-7 gap-4">
      {showMenuButton && (
        <button
          onClick={onMenuClick}
          className="p-2 rounded-xl text-aubergine hover:bg-lavender transition-colors lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
      )}
      <div className="flex items-center gap-2 lg:hidden">
        <div className="w-8 h-8 bg-aubergine rounded-xl flex items-center justify-center">
          <WelloraLogo size={18} variant="brand" />
        </div>
        <span className="font-heading font-bold text-aubergine tracking-tight">WELLORA</span>
      </div>

      {/* Subtle date & portal context on desktop */}
      <div className="hidden lg:flex items-center gap-2.5 text-xs font-ui text-secondary-text">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-lavender-light border border-lavender text-aubergine font-medium">
          <CalendarDays size={13} className="text-marigold-600" />
          {todayLabel}
        </span>
        <span className="text-secondary-text/70">·</span>
        <span className="font-medium text-secondary-text">{roleBadge} Workspace</span>
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => { setShowNotif(v => !v); setShowProfile(false); }}
            className="relative p-2.5 rounded-xl text-aubergine bg-lavender-light/70 hover:bg-lavender transition-colors border border-ice-silver/70"
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-marigold text-aubergine-950 rounded-full text-[10px] font-ui flex items-center justify-center font-bold shadow-sm">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <AnimatePresence>
            {showNotif && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-dropdown border border-ice-silver overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-ice-silver bg-lavender-light/50">
                  <h3 className="text-sm font-ui font-bold text-aubergine">Notifications</h3>
                  {unreadCount > 0 && (
                    <button onClick={() => user && markAllAsRead(user.id)} className="text-xs font-ui font-semibold text-aubergine hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto scrollbar-thin">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-sm text-secondary-text">No notifications</div>
                  ) : (
                    notifications.map(n => (
                      <div
                        key={n.id}
                        onClick={() => markAsRead(n.id)}
                        className={`px-4 py-3 border-b border-ice-silver/60 cursor-pointer hover:bg-lavender-light/50 transition-colors ${
                          !n.isRead ? 'bg-lavender-light/60' : ''
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          {!n.isRead && <div className="w-2 h-2 bg-marigold rounded-full flex-shrink-0 mt-1.5" />}
                          <div className={!n.isRead ? '' : 'pl-4'}>
                            <p className="text-xs font-ui font-semibold text-aubergine">{n.title}</p>
                            <p className="text-xs text-secondary-text mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-secondary-text/70 mt-1">
                              {format(new Date(n.createdAt), 'MMM d, h:mm a')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-3 text-center border-t border-ice-silver bg-lavender-light/30">
                  <Link
                    to={`/${user?.role}/notifications`}
                    onClick={() => setShowNotif(false)}
                    className="text-xs font-ui text-aubergine font-semibold hover:underline"
                  >
                    View all notifications
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile */}
        <div ref={profileRef} className="relative">
          <button
            onClick={() => { setShowProfile(v => !v); setShowNotif(false); }}
            className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl bg-lavender-light/70 hover:bg-lavender border border-ice-silver/70 transition-colors"
          >
            <div className="w-8 h-8 bg-gradient-to-br from-aubergine to-aubergine-700 rounded-lg flex items-center justify-center text-marigold text-xs font-ui font-bold shadow-sm">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-ui font-semibold text-aubergine leading-none">{user?.name.split(' ')[0]}</p>
              <p className="text-[10px] font-ui text-secondary-text mt-0.5">{roleBadge}</p>
            </div>
            <ChevronDown size={14} className="text-secondary-text hidden sm:block" />
          </button>
          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: -6 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: -6 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-full mt-2 w-60 bg-white rounded-2xl shadow-dropdown border border-ice-silver overflow-hidden"
              >
                <div className="px-4 py-3.5 border-b border-ice-silver bg-lavender-light/50">
                  <p className="text-sm font-ui font-bold text-aubergine truncate">{user?.name}</p>
                  <p className="text-xs text-secondary-text truncate">{user?.email}</p>
                </div>
                <div className="py-1.5">
                  <Link
                    to={settingsPath}
                    onClick={() => setShowProfile(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-ui text-secondary-text hover:text-aubergine hover:bg-lavender-light transition-colors"
                  >
                    <User size={15} />Profile &amp; Settings
                  </Link>
                  <Link
                    to={settingsPath}
                    onClick={() => setShowProfile(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm font-ui text-secondary-text hover:text-aubergine hover:bg-lavender-light transition-colors"
                  >
                    <Settings size={15} />Account Settings
                  </Link>
                  <div className="border-t border-ice-silver my-1" />
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-ui text-error hover:bg-error/5 transition-colors"
                  >
                    <LogOut size={15} />Sign Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};
