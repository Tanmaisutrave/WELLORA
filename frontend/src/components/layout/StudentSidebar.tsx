import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Video, MessageSquare, Users, Calendar,
  BookOpen, BarChart2, GraduationCap, Award, Activity,
  X, Bell, LogOut, PanelLeftClose, PanelLeftOpen
} from 'lucide-react';
import { WelloraLogo } from '../common/WelloraLogo';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { toast } from '../../store/toastStore';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/student/dashboard' },
  { label: '24×7 Live Counselling', icon: Video, to: '/student/live-counselling' },
  { label: 'Chat Counselling', icon: MessageSquare, to: '/student/chat' },
  { label: 'Face-to-Face', icon: Users, to: '/student/face-to-face' },
  { label: 'Appointments', icon: Calendar, to: '/student/appointments' },
  { label: 'Self-Help Centre', icon: BookOpen, to: '/student/self-help' },
  { label: 'Assessments & Mood', icon: BarChart2, to: '/student/assessments' },
  { label: 'Workshops', icon: GraduationCap, to: '/student/workshops' },
  { label: 'Specialised Trainings', icon: Award, to: '/student/trainings' },
  { label: 'My Activities', icon: Activity, to: '/student/activities' },
  { label: 'Notifications', icon: Bell, to: '/student/notifications', showBadge: true },
];

interface StudentSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { getUnreadCount } = useNotificationStore();
  const [collapsed, setCollapsed] = useState(false);

  const unreadCount = user ? getUnreadCount(user.id) : 0;

  const handleLogout = () => {
    logout();
    toast.success('Signed out', 'You have been signed out successfully.');
    navigate('/');
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-aubergine-950/45 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed lg:static inset-y-0 left-0 z-30 bg-gradient-to-b from-aubergine via-aubergine-800 to-aubergine-950 text-white shadow-sidebar flex flex-col
          transition-all duration-200 ease-in-out
          ${collapsed ? 'lg:w-20 w-64' : 'w-64'}
          ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-4 h-16 border-b border-white/10 flex-shrink-0">
          <Link to="/student/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 bg-white/10 border border-white/15 rounded-xl flex items-center justify-center flex-shrink-0">
              <WelloraLogo size={20} variant="brand" />
            </div>
            {!collapsed && (
              <span className="font-heading font-bold text-lg text-white tracking-tight truncate">
                WELLORA
              </span>
            )}
          </Link>
          <button
            onClick={() => setCollapsed(v => !v)}
            className="hidden lg:flex p-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-colors"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        {/* Portal Label */}
        {!collapsed && (
          <div className="px-5 py-3 border-b border-white/10 flex-shrink-0">
            <p className="text-[10px] font-ui font-semibold uppercase tracking-widest text-marigold">
              Student Portal
            </p>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto scrollbar-sidebar py-3 px-3 space-y-0.5">
          {navItems.map(item => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                title={collapsed ? item.label : undefined}
                className={`${isActive ? 'sidebar-link-active' : 'sidebar-link-inactive'} ${
                  collapsed ? 'lg:justify-center lg:px-2.5' : ''
                }`}
              >
                <item.icon size={17} className="flex-shrink-0" />
                {!collapsed && <span className="truncate flex-1">{item.label}</span>}
                {!collapsed && item.showBadge && unreadCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      isActive
                        ? 'bg-aubergine text-white'
                        : 'bg-marigold text-aubergine-950'
                    }`}
                  >
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3.5 border-t border-white/10 flex-shrink-0 space-y-2.5">
          {!collapsed && (
            <div className="bg-white/8 border border-white/10 rounded-xl p-3">
              <p className="text-xs font-ui font-semibold text-white">Need immediate help?</p>
              <p className="text-[11px] text-lavender/70 mt-0.5">24×7 support is always open</p>
              <Link
                to="/student/live-counselling"
                onClick={onClose}
                className="btn-marigold btn-sm mt-2.5 w-full text-center text-xs rounded-lg"
              >
                Connect Now
              </Link>
            </div>
          )}
          <button
            onClick={handleLogout}
            title={collapsed ? 'Log Out' : undefined}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-ui font-medium text-lavender/80 hover:text-white hover:bg-white/10 transition-colors ${
              collapsed ? 'lg:justify-center lg:px-2.5' : ''
            }`}
          >
            <LogOut size={17} className="flex-shrink-0" />
            {!collapsed && <span>Log Out</span>}
          </button>
        </div>
      </aside>
    </>
  );
};
