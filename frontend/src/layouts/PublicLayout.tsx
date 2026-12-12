import React from 'react';
import { Outlet } from 'react-router-dom';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { PublicFooter } from '../components/layout/PublicFooter';

export const PublicLayout: React.FC = () => (
  <div className="min-h-screen flex flex-col bg-ivory">
    <PublicNavbar />
    <main className="flex-1 pt-16">
      <Outlet />
    </main>
    <PublicFooter />
  </div>
);
