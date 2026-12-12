import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { CounsellorSidebar } from '../components/layout/CounsellorSidebar';
import { DashboardHeader } from '../components/layout/DashboardHeader';

export const CounsellorLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-ivory overflow-hidden">
      <CounsellorSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <DashboardHeader showMenuButton onMenuClick={() => setSidebarOpen(v => !v)} />
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="p-4 md:p-6 max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
