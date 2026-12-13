import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { WelloraLogo } from '../common/WelloraLogo';
import { motion, AnimatePresence } from 'framer-motion';

const navLinks = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'Our Impact', to: '/impact' },
  { label: 'Resources', to: '/resources' },
  { label: 'Contact', to: '/contact' },
];

export const PublicNavbar: React.FC = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 16);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileOpen(false);
  }, [location.pathname]);

  return (
    <>
      <nav
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
          isScrolled
            ? 'bg-white/95 backdrop-blur-md shadow-card border-b border-ice-silver'
            : 'bg-white/85 backdrop-blur-md border-b border-ice-silver/60'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-[72px] gap-4">
            {/* Brand */}
            <Link to="/" className="flex items-center gap-2.5 group flex-shrink-0">
              <div className="w-9 h-9 bg-aubergine rounded-xl flex items-center justify-center shadow-sm group-hover:bg-aubergine-600 transition-colors">
                <WelloraLogo size={22} variant="brand" />
              </div>
              <div className="leading-none">
                <span className="font-heading font-bold text-xl text-aubergine tracking-tight block">
                  WELLORA
                </span>
                <span className="hidden sm:block text-[10px] font-ui font-medium text-secondary-text tracking-wide mt-0.5">
                  Student Mental Health &amp; Wellness
                </span>
              </div>
            </Link>

            {/* Desktop nav */}
            <div className="hidden lg:flex items-center gap-1">
              {navLinks.map(link => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`relative px-3.5 py-2 rounded-xl text-sm font-ui font-medium transition-colors ${
                      isActive
                        ? 'text-aubergine font-semibold'
                        : 'text-secondary-text hover:text-aubergine hover:bg-lavender-light/70'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="public-nav-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                        className="absolute inset-0 rounded-xl bg-lavender -z-10"
                      />
                    )}
                    {link.label}
                    {isActive && (
                      <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-marigold" />
                    )}
                  </Link>
                );
              })}
            </div>

            {/* Auth CTAs */}
            <div className="hidden lg:flex items-center gap-2.5 flex-shrink-0">
              <Link to="/login" className="btn-outline btn-sm rounded-full px-4">
                Log In
              </Link>
              <Link to="/register" className="btn-marigold btn-sm rounded-full px-5">
                Sign Up
              </Link>
            </div>

            {/* Mobile / Tablet toggle */}
            <button
              onClick={() => setIsMobileOpen(v => !v)}
              className="lg:hidden p-2 rounded-xl text-aubergine hover:bg-lavender transition-colors"
              aria-label="Toggle navigation menu"
            >
              {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile / Tablet drawer */}
      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="fixed top-[72px] inset-x-0 z-30 bg-white/98 backdrop-blur-md border-b border-ice-silver shadow-dropdown lg:hidden"
          >
            <div className="px-4 py-4 space-y-1 max-h-[calc(100vh-72px)] overflow-y-auto">
              {navLinks.map(link => {
                const isActive = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-ui font-medium transition-colors ${
                      isActive
                        ? 'text-aubergine bg-lavender font-semibold'
                        : 'text-secondary-text hover:text-aubergine hover:bg-lavender-light'
                    }`}
                  >
                    <span>{link.label}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-marigold" />}
                  </Link>
                );
              })}
              <div className="pt-3 mt-2 border-t border-ice-silver grid grid-cols-2 gap-2.5">
                <Link to="/login" className="btn-outline w-full text-center rounded-xl">
                  Log In
                </Link>
                <Link to="/register" className="btn-marigold w-full text-center rounded-xl">
                  Sign Up
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
