import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Video, MessageSquare, Users, Calendar,
  BookOpen, BarChart2, GraduationCap, Award, Activity,
  X, Bell
} from 'lucide-react';
import { WelloraLogo } from '../common/WelloraLogo';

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
  { label: 'Notifications', icon: Bell, to: '/student/notifications' },
];

interface StudentSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 z-20 bg-main-text/30 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-60 bg-white border-r border-border flex flex-col
        transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-primary rounded-lg flex items-center justify-center">
              <WelloraLogo size={18} className="text-white" />
            </div>
            <span className="font-heading font-bold text-primary tracking-tight">WELLORA</span>
          </div>
          <button onClick={onClose} className="lg:hidden p-1 text-secondary-text hover:text-primary transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Label */}
        <div className="px-5 py-3 border-b border-border flex-shrink-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-secondary-text">Student Portal</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto scrollbar-thin py-3 px-3">
          {navItems.map(item => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={isActive ? 'sidebar-link-active mb-0.5' : 'sidebar-link-inactive mb-0.5'}
              >
                <item.icon size={17} className="flex-shrink-0" />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-4 border-t border-border flex-shrink-0">
          <div className="bg-mint rounded-lg p-3">
            <p className="text-xs font-semibold text-primary">Need immediate help?</p>
            <p className="text-xs text-secondary-text mt-0.5">24×7 crisis support available</p>
            <Link to="/student/live-counselling" className="btn-primary btn-sm mt-2 w-full text-center text-xs">
              Connect Now
            </Link>
          </div>
        </div>
      </aside>
    </>
  );
};
