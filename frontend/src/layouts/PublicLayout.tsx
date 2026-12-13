import React from 'react';
import { Outlet } from 'react-router-dom';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { PublicFooter } from '../components/layout/PublicFooter';
import { AmbientMouseGlow } from '../components/common/MouseSpotlight';

export const PublicLayout: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-ivory relative">
    <AmbientMouseGlow variant="public" />
    <PublicNavbar />
    <main className="flex-1 pt-[72px] overflow-x-hidden relative z-0">
      <Outlet />
    </main>
    <PublicFooter />
  </div>
);
