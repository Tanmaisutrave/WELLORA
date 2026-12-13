import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ShieldAlert } from 'lucide-react';
import { WelloraLogo } from '../common/WelloraLogo';

export const PublicFooter: React.FC = () => (
  <footer className="bg-gradient-to-b from-aubergine to-aubergine-950 text-white border-t border-white/10">
    <div className="max-w-7xl mx-auto px-6 py-16">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-9 h-9 bg-white/10 border border-white/15 rounded-xl flex items-center justify-center">
              <WelloraLogo size={22} variant="brand" />
            </div>
            <div>
              <span className="font-heading font-bold text-xl tracking-tight text-white block leading-none">
                WELLORA
              </span>
              <span className="text-[10px] font-ui text-lavender/70 tracking-wider uppercase">
                Campus Wellness Companion
              </span>
            </div>
          </div>
          <p className="text-sm text-lavender/75 leading-relaxed mb-5">
            Your Wellbeing. Your Journey.<br />
            An integrated student mental health and wellness platform built for modern university communities.
          </p>
          <p className="text-xs font-ui text-white/45">
            © {new Date().getFullYear()} WELLORA. All rights reserved.
          </p>
        </div>

        {/* Platform */}
        <div>
          <h4 className="font-ui font-semibold text-xs uppercase tracking-widest text-marigold mb-4">
            Explore
          </h4>
          <ul className="space-y-2.5">
            {[
              { label: 'About WELLORA', to: '/about' },
              { label: 'Wellness Services', to: '/services' },
              { label: 'How It Works', to: '/how-it-works' },
              { label: 'Our Impact', to: '/impact' },
              { label: 'Resources Library', to: '/resources' },
              { label: 'Contact Us', to: '/contact' },
            ].map(item => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-sm text-lavender/75 hover:text-marigold transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Portals */}
        <div>
          <h4 className="font-ui font-semibold text-xs uppercase tracking-widest text-marigold mb-4">
            Portals
          </h4>
          <ul className="space-y-2.5">
            {[
              { label: 'Student Portal', to: '/login' },
              { label: 'Create Student Account', to: '/register' },
              { label: 'Counsellor Access', to: '/login/counsellor' },
              { label: 'Administrator Portal', to: '/login/admin' },
              { label: 'Reset Password', to: '/forgot-password' },
            ].map(item => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className="text-sm text-lavender/75 hover:text-marigold transition-colors"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact & Crisis */}
        <div>
          <h4 className="font-ui font-semibold text-xs uppercase tracking-widest text-marigold mb-4">
            Campus Support
          </h4>
          <ul className="space-y-3">
            <li className="flex items-start gap-2.5 text-sm text-lavender/75">
              <MapPin size={15} className="flex-shrink-0 mt-0.5 text-marigold/80" />
              <span>Wellbeing Centre, Health Building<br />University Campus</span>
            </li>
            <li className="flex items-center gap-2.5 text-sm text-lavender/75">
              <Phone size={15} className="flex-shrink-0 text-marigold/80" />
              <span>+1 (555) 100-5000</span>
            </li>
            <li className="flex items-center gap-2.5 text-sm text-lavender/75">
              <Mail size={15} className="flex-shrink-0 text-marigold/80" />
              <span>support@wellora.edu</span>
            </li>
          </ul>
          <div className="mt-5 p-3.5 bg-white/8 rounded-xl border border-marigold/30">
            <p className="text-xs font-ui font-semibold text-marigold flex items-center gap-1.5">
              <ShieldAlert size={14} /> 24×7 Crisis Helpline
            </p>
            <p className="text-xs text-white/85 mt-1 font-medium">+1 (555) 911-HELP</p>
            <p className="text-[11px] text-lavender/55 mt-0.5">Demo only — contact local emergency services in real crises</p>
          </div>
        </div>
      </div>

      <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-lavender/50">
          WELLORA Student Mental Health &amp; Wellness Platform · Academic demonstration environment.
        </p>
        <div className="flex gap-5 text-xs font-ui text-lavender/55">
          <Link to="/about" className="hover:text-white transition-colors">Privacy</Link>
          <Link to="/services" className="hover:text-white transition-colors">Accessibility</Link>
          <Link to="/contact" className="hover:text-white transition-colors">Support</Link>
        </div>
      </div>
    </div>
  </footer>
);
