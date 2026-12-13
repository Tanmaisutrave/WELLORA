import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Stethoscope, ShieldCheck, Info, ArrowRight, Shield, Clock, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { WelloraLogo } from '../../components/common/WelloraLogo';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { AmbientMouseGlow, SpotlightSection } from '../../components/common/MouseSpotlight';
import { FormInput } from '../../components/forms/FormInput';
import { useAuthStore } from '../../store/authStore';
import { toast } from '../../store/toastStore';
import type { UserRole } from '../../types';

const schema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(1, 'Please enter your password'),
  rememberMe: z.boolean().optional(),
});
type FormData = z.infer<typeof schema>;

const roles: { key: UserRole; label: string; icon: React.ReactNode; desc: string }[] = [
  { key: 'student', label: 'Student', icon: <GraduationCap size={17} />, desc: 'Access your wellbeing portal' },
  { key: 'counsellor', label: 'Counsellor', icon: <Stethoscope size={17} />, desc: 'Manage sessions & students' },
  { key: 'admin', label: 'Admin', icon: <ShieldCheck size={17} />, desc: 'University administration' },
];

// Demo credentials that match the seeded backend accounts
const demoCreds = [
  { role: 'student' as UserRole, email: 'student@wellora.edu', password: 'Student@1234' },
  { role: 'counsellor' as UserRole, email: 'counsellor@wellora.edu', password: 'Counsel@1234' },
  { role: 'admin' as UserRole, email: 'admin@wellora.edu', password: 'Admin@1234' },
];

interface LoginProps {
  defaultRole?: UserRole;
}

export const Login: React.FC<LoginProps> = ({ defaultRole = 'student' }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    setSelectedRole(defaultRole);
  }, [defaultRole]);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    const result = await login(data.email, data.password, selectedRole);
    if (result.success) {
      const user = useAuthStore.getState().user;
      toast.success('Welcome back!', `Signed in as ${user?.name}`);
      if (user?.role === 'student') navigate('/student/dashboard');
      else if (user?.role === 'counsellor') navigate('/counsellor/dashboard');
      else if (user?.role === 'admin') navigate('/admin/dashboard');
    } else {
      toast.error('Sign in failed', result.error);
    }
  };

  const fillDemo = (role: UserRole) => {
    const cred = demoCreds.find(c => c.role === role);
    if (cred) {
      setValue('email', cred.email);
      setValue('password', cred.password);
      setSelectedRole(role);
    }
  };

  return (
    <div className="min-h-screen bg-lavender-wash flex relative">
      <AmbientMouseGlow variant="auth" />

      {/* Left Interactive Editorial Panel (Desktop) */}
      <SpotlightSection
        tone="dark"
        showGridReveal
        className="hidden lg:flex lg:w-5/12 bg-aubergine-radial text-white flex-col justify-between p-12 overflow-hidden"
      >
        <div className="flex flex-col justify-between h-full">
          <svg
            aria-hidden="true"
            viewBox="0 0 600 800"
            className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
            preserveAspectRatio="none"
          >
            <path
              d="M0,560 C180,460 360,640 600,480 L600,800 L0,800 Z"
              fill="#E6E0F0"
              fillOpacity="0.16"
            />
            <path
              d="M-20,220 C160,300 380,120 620,240"
              fill="none"
              stroke="#EAAA00"
              strokeWidth="2"
              strokeOpacity="0.4"
            />
          </svg>

          <Link to="/" className="relative z-10 flex items-center gap-3 w-fit">
            <div className="w-10 h-10 bg-white/10 border border-white/15 rounded-xl flex items-center justify-center">
              <WelloraLogo size={24} variant="brand" />
            </div>
            <div>
              <span className="font-heading font-bold text-xl text-white tracking-tight block leading-none">
                WELLORA
              </span>
              <span className="text-[10px] font-ui text-lavender/75 uppercase tracking-wider">
                Campus Wellness
              </span>
            </div>
          </Link>

          <div className="relative z-10 my-auto py-8 space-y-7">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-marigold text-xs font-ui font-semibold mb-4">
                <Sparkles size={12} /> Safe &amp; Confidential Space
              </span>
              <h2 className="text-3xl xl:text-4xl font-heading font-bold text-white leading-tight">
                Your wellbeing, <br />
                <span className="font-editorial text-marigold italic font-semibold tracking-normal">
                  in caring hands.
                </span>
              </h2>
              <p className="text-lavender/85 leading-relaxed mt-3 text-sm max-w-sm">
                Sign in to connect with counsellors, log your daily mood, attend workshops, and continue your wellness journey.
              </p>
            </div>

            <AbstractVisual3D variant="prism" className="h-48" />

            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { icon: Shield, label: 'Fully Confidential' },
                { icon: Clock, label: '24×7 Support' },
              ].map(item => (
                <div key={item.label} className="flex items-center gap-2.5 bg-white/8 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs font-ui text-lavender/90">
                  <item.icon size={15} className="text-marigold flex-shrink-0" />
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-lavender/50 text-xs font-ui">
            WELLORA – Student Mental Health &amp; Wellness Platform
          </p>
        </div>
      </SpotlightSection>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          {/* Mobile Brand Header */}
          <Link to="/" className="flex items-center justify-center gap-2.5 mb-7 lg:hidden">
            <div className="w-9 h-9 bg-aubergine rounded-xl flex items-center justify-center shadow-sm">
              <WelloraLogo size={20} variant="brand" />
            </div>
            <span className="font-heading font-bold text-xl text-aubergine">WELLORA</span>
          </Link>

          <div className="card p-7 sm:p-9 bg-white/95 backdrop-blur-sm shadow-3d border-ice-silver">
            <div className="text-center mb-6">
              <h1 className="text-3xl font-heading font-bold text-aubergine">Welcome Back</h1>
              <p className="text-sm text-secondary-text mt-1">Log in to your WELLORA account</p>
            </div>

            {/* Interactive Role Selector */}
            <div className="grid grid-cols-3 gap-2 mb-6">
              {roles.map(role => {
                const active = selectedRole === role.key;
                return (
                  <button
                    key={role.key}
                    type="button"
                    onClick={() => setSelectedRole(role.key)}
                    className={`relative flex flex-col items-center gap-1.5 py-3 px-2 rounded-xl border text-xs font-ui font-semibold transition-all ${
                      active
                        ? 'border-aubergine text-aubergine shadow-sm'
                        : 'border-ice-silver bg-ivory/60 text-secondary-text hover:border-aubergine/30 hover:text-aubergine'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="login-role-pill"
                        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-xl bg-lavender -z-10"
                      />
                    )}
                    <span className={active ? 'text-aubergine' : 'text-secondary-text'}>{role.icon}</span>
                    <span>{role.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Demo credentials quick-fill */}
            <div className="bg-lavender-light/80 border border-lavender rounded-xl p-3.5 mb-6">
              <div className="flex items-start gap-2.5">
                <Info size={15} className="text-aubergine flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-xs font-ui font-bold text-aubergine">Demo Credentials</p>
                  <p className="text-[11px] text-secondary-text mt-0.5">Click a role to auto-fill:</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {demoCreds.map(c => (
                      <button
                        key={c.role}
                        type="button"
                        onClick={() => fillDemo(c.role)}
                        className="text-[11px] font-ui font-semibold bg-white text-aubergine border border-ice-silver px-2.5 py-1 rounded-lg hover:border-marigold hover:bg-marigold-50 transition-colors capitalize"
                      >
                        {c.role}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <FormInput
                label="Email Address"
                type="email"
                placeholder={`${selectedRole}@wellora.edu`}
                autoComplete="email"
                {...register('email')}
                error={errors.email?.message}
                required
              />
              <FormInput
                label="Password"
                type="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                {...register('password')}
                error={errors.password?.message}
                required
              />
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" {...register('rememberMe')} className="w-4 h-4 accent-aubergine rounded" />
                  <span className="text-xs font-ui text-secondary-text">Remember me</span>
                </label>
                <Link to="/forgot-password" className="text-xs font-ui font-semibold text-aubergine hover:text-mocha hover:underline">
                  Forgot password?
                </Link>
              </div>
              <button type="submit" disabled={isLoading} className="btn-marigold btn-lg w-full rounded-xl mt-2 group">
                {isLoading ? 'Signing in…' : `Log in as ${roles.find(r => r.key === selectedRole)?.label}`}
                {!isLoading && <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
              </button>
            </form>

            <p className="text-xs font-ui text-center text-secondary-text mt-6 pt-5 border-t border-ice-silver/70">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="text-aubergine font-bold hover:underline">
                Sign Up
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
