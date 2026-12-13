import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { StudentSidebar } from '../components/layout/StudentSidebar';
import { DashboardHeader } from '../components/layout/DashboardHeader';
import { AmbientMouseGlow } from '../components/common/MouseSpotlight';

export const StudentLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-ivory overflow-hidden relative">
      <AmbientMouseGlow variant="workspace" />
      <StudentSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-gradient-to-br from-ivory via-lavender-light/40 to-ice-silver/30">
        <DashboardHeader
          showMenuButton
          onMenuClick={() => setSidebarOpen(v => !v)}
        />
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};
