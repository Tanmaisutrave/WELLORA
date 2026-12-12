import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Settings, Activity, BarChart2, Bell, Mail, X } from 'lucide-react';
import { WelloraLogo } from '../common/WelloraLogo';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/admin/dashboard' },
  { label: 'User Management', icon: Users, to: '/admin/users' },
  { label: 'Services & Programs', icon: Settings, to: '/admin/services' },
  { label: 'Activity Monitoring', icon: Activity, to: '/admin/activities' },
  { label: 'Analytics & Reports', icon: BarChart2, to: '/admin/analytics' },
  { label: 'Contact Enquiries', icon: Mail, to: '/admin/enquiries' },
  { label: 'Notifications', icon: Bell, to: '/admin/notifications' },
];

interface AdminSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ isOpen, onClose }) => {
  const location = useLocation();

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-20 bg-main-text/30 backdrop-blur-sm lg:hidden" onClick={onClose} />
      )}
      <aside className={`fixed lg:static inset-y-0 left-0 z-30 w-60 bg-white border-r border-border flex flex-col
        transition-transform duration-200 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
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
        <div className="px-5 py-3 border-b border-border flex-shrink-0">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-secondary-text">Admin Portal</p>
        </div>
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
        <div className="p-4 border-t border-border flex-shrink-0">
          <div className="bg-primary/5 rounded-lg p-3">
            <p className="text-xs font-semibold text-primary">University Admin</p>
            <p className="text-xs text-secondary-text mt-0.5">Platform oversight and analytics dashboard.</p>
          </div>
        </div>
      </aside>
    </>
  );
};
