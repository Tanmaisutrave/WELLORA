import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin } from 'lucide-react';
import { WelloraLogo } from '../common/WelloraLogo';

export const PublicFooter: React.FC = () => (
  <footer className="bg-primary text-white">
    <div className="max-w-7xl mx-auto px-6 py-14">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
        {/* Brand */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
              <WelloraLogo size={20} className="text-white" />
            </div>
            <span className="font-heading font-bold text-xl tracking-tight">WELLORA</span>
          </div>
          <p className="text-sm text-white/70 leading-relaxed mb-5">
            Your Wellbeing. Your Journey.<br />
            An integrated student mental health and wellness platform serving universities.
          </p>
          <p className="text-xs text-white/50">
            © {new Date().getFullYear()} WELLORA. All rights reserved.
          </p>
        </div>

        {/* Platform */}
        <div>
          <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-white/50 mb-4">Platform</h4>
          <ul className="space-y-2.5">
            {[
              { label: 'About WELLORA', to: '/about' },
              { label: 'Our Services', to: '/services' },
              { label: 'Resources', to: '/resources' },
              { label: 'Contact Us', to: '/contact' },
            ].map(item => (
              <li key={item.to}>
                <Link to={item.to} className="text-sm text-white/70 hover:text-white transition-colors">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Support */}
        <div>
          <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-white/50 mb-4">Support</h4>
          <ul className="space-y-2.5">
            {[
              { label: 'Student Portal', to: '/login' },
              { label: 'Counsellor Access', to: '/login/counsellor' },
              { label: 'Admin Portal', to: '/login/admin' },
              { label: 'Emergency Support', to: '/contact' },
            ].map(item => (
              <li key={item.to}>
                <Link to={item.to} className="text-sm text-white/70 hover:text-white transition-colors">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Contact */}
        <div>
          <h4 className="font-heading font-semibold text-sm uppercase tracking-wider text-white/50 mb-4">Contact</h4>
          <ul className="space-y-3">
            <li className="flex items-start gap-2.5 text-sm text-white/70">
              <MapPin size={15} className="flex-shrink-0 mt-0.5 text-white/40" />
              <span>Wellbeing Centre, Health Building<br />University Campus</span>
            </li>
            <li className="flex items-center gap-2.5 text-sm text-white/70">
              <Phone size={15} className="flex-shrink-0 text-white/40" />
              <span>+1 (555) 100-5000</span>
            </li>
            <li className="flex items-center gap-2.5 text-sm text-white/70">
              <Mail size={15} className="flex-shrink-0 text-white/40" />
              <span>wellbeing@university.edu</span>
            </li>
          </ul>
          <div className="mt-5 p-3 bg-error/20 rounded-lg border border-error/30">
            <p className="text-xs text-white/90 font-medium">🆘 24×7 Crisis Line</p>
            <p className="text-xs text-white/70 mt-0.5">+1 (555) 911-HELP</p>
            <p className="text-xs text-white/50 mt-1">Demo only — not a real emergency line</p>
          </div>
        </div>
      </div>

      <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-xs text-white/40">
          WELLORA is a demonstration frontend project. No real clinical services are provided.
        </p>
        <div className="flex gap-5">
          <span className="text-xs text-white/40 hover:text-white/60 cursor-pointer transition-colors">Privacy Policy</span>
          <span className="text-xs text-white/40 hover:text-white/60 cursor-pointer transition-colors">Terms of Use</span>
          <span className="text-xs text-white/40 hover:text-white/60 cursor-pointer transition-colors">Accessibility</span>
        </div>
      </div>
    </div>
  </footer>
);
