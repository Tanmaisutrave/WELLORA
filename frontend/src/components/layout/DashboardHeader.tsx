import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, User, Settings, LogOut, Menu } from 'lucide-react';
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

  // Load notifications when header mounts (once per session)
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

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-border h-16 flex items-center px-4 md:px-6 gap-4">
      {showMenuButton && (
        <button onClick={onMenuClick}
          className="p-2 rounded-md text-secondary-text hover:text-primary hover:bg-mint transition-colors lg:hidden">
          <Menu size={20} />
        </button>
      )}
      <div className="flex items-center gap-2 lg:hidden">
        <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
          <WelloraLogo size={18} className="text-white" />
        </div>
        <span className="font-heading font-bold text-primary tracking-tight">WELLORA</span>
      </div>

      <div className="ml-auto flex items-center gap-2">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => { setShowNotif(v => !v); setShowProfile(false); }}
            className="relative p-2 rounded-md text-secondary-text hover:text-primary hover:bg-mint transition-colors"
            aria-label="Notifications">
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-4 h-4 bg-error rounded-full text-white text-[10px] flex items-center justify-center font-bold">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <AnimatePresence>
            {showNotif && (
              <motion.div initial={{ opacity: 0, scale: 0.95, y: -5 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -5 }} transition={{ duration: 0.12 }}
                className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-dropdown border border-border overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <h3 className="text-sm font-heading font-semibold">Notifications</h3>
                  {unreadCount > 0 && (
                    <button onClick={() => user && markAllAsRead(user.id)} className="text-xs text-primary hover:underline">
                      Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto scrollbar-thin">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center text-sm text-secondary-text">No notifications</div>
                  ) : (
                    notifications.map(n => (
                      <div key={n.id} onClick={() => markAsRead(n.id)}
                        className={`px-4 py-3 border-b border-border/60 cursor-pointer hover:bg-ivory transition-colors ${!n.isRead ? 'bg-mint/20' : ''}`}>
                        <div className="flex items-start gap-2">
                          {!n.isRead && <div className="w-1.5 h-1.5 bg-primary rounded-full flex-shrink-0 mt-1.5" />}
                          <div className={!n.isRead ? '' : 'pl-3.5'}>
                            <p className="text-xs font-semibold text-main-text">{n.title}</p>
                            <p className="text-xs text-secondary-text mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-secondary-text/60 mt-1">
                              {format(new Date(n.createdAt), 'MMM d, h:mm a')}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <div className="p-3 text-center border-t border-border">
                  <Link to={`/${user?.role}/notifications`} onClick={() => setShowNotif(false)}
                    className="text-xs text-primary font-medium hover:underline">
                    View all notifications
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile */}
        <div ref={profileRef} className="relative">
          <button onClick={() => { setShowProfile(v => !v); setShowNotif(false); }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-mint transition-colors">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold text-main-text leading-none">{user?.name.split(' ')[0]}</p>
              <p className="text-[10px] text-secondary-text mt-0.5">{roleBadge}</p>
            </div>
            <ChevronDown size={14} className="text-secondary-text hidden sm:block" />
          </button>
          <AnimatePresence>
            {showProfile && (
              <motion.div initial={{ opacity: 0, scale: 0.95, y: -5 }} animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: -5 }} transition={{ duration: 0.12 }}
                className="absolute right-0 top-full mt-2 w-56 bg-white rounded-xl shadow-dropdown border border-border overflow-hidden">
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-sm font-semibold text-main-text">{user?.name}</p>
                  <p className="text-xs text-secondary-text">{user?.email}</p>
                </div>
                <div className="py-1">
                  <Link to={settingsPath} onClick={() => setShowProfile(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-secondary-text hover:text-primary hover:bg-mint/50 transition-colors">
                    <User size={15} />Profile & Settings
                  </Link>
                  <Link to={settingsPath} onClick={() => setShowProfile(false)}
                    className="flex items-center gap-3 px-4 py-2.5 text-sm text-secondary-text hover:text-primary hover:bg-mint/50 transition-colors">
                    <Settings size={15} />Account Settings
                  </Link>
                  <div className="border-t border-border my-1" />
                  <button onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-error hover:bg-error/5 transition-colors">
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
