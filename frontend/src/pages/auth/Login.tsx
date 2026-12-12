import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Stethoscope, ShieldCheck, Info } from 'lucide-react';
import { WelloraLogo } from '../../components/common/WelloraLogo';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
  { key: 'student',    label: 'Student',    icon: <GraduationCap size={18} />, desc: 'Access your wellbeing portal' },
  { key: 'counsellor', label: 'Counsellor', icon: <Stethoscope size={18} />,   desc: 'Manage sessions & students' },
  { key: 'admin',      label: 'Admin',      icon: <ShieldCheck size={18} />,   desc: 'University administration' },
];

// Demo credentials that match the seeded backend accounts
const demoCreds = [
  { role: 'student'    as UserRole, email: 'student@wellora.edu',    password: 'Student@1234' },
  { role: 'counsellor' as UserRole, email: 'counsellor@wellora.edu', password: 'Counsel@1234' },
  { role: 'admin'      as UserRole, email: 'admin@wellora.edu',      password: 'Admin@1234'   },
];

interface LoginProps { defaultRole?: UserRole }

export const Login: React.FC<LoginProps> = ({ defaultRole = 'student' }) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(defaultRole);
  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();

  const { register, handleSubmit, setValue, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    const result = await login(data.email, data.password, selectedRole);
    if (result.success) {
      const user = useAuthStore.getState().user;
      toast.success('Welcome back!', `Signed in as ${user?.name}`);
      if (user?.role === 'student')    navigate('/student/dashboard');
      else if (user?.role === 'counsellor') navigate('/counsellor/dashboard');
      else if (user?.role === 'admin') navigate('/admin/dashboard');
    } else {
      toast.error('Sign in failed', result.error);
    }
  };

  const fillDemo = (role: UserRole) => {
    const cred = demoCreds.find(c => c.role === role);
    if (cred) { setValue('email', cred.email); setValue('password', cred.password); setSelectedRole(role); }
  };

  return (
    <div className="min-h-screen bg-ivory flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-5/12 bg-primary flex-col justify-between p-12">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center">
            <WelloraLogo size={22} className="text-white" />
          </div>
          <span className="font-heading font-bold text-xl text-white">WELLORA</span>
        </Link>
        <div>
          <h2 className="text-3xl font-heading font-bold text-white mb-4">Your wellbeing,<br />in safe hands.</h2>
          <p className="text-white/60 leading-relaxed mb-8">Sign in to access counselling services, track your mood, join workshops, and manage your complete wellbeing journey.</p>
          <div className="space-y-3">
            {['Fully confidential','Available 24×7','Qualified counsellors','Evidence-based tools'].map(item => (
              <div key={item} className="flex items-center gap-2.5 text-white/80 text-sm">
                <div className="w-1.5 h-1.5 bg-success rounded-full" />{item}
              </div>
            ))}
          </div>
        </div>
        <p className="text-white/30 text-xs">WELLORA – University Mental Health Platform</p>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Link to="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <WelloraLogo size={19} className="text-white" />
            </div>
            <span className="font-heading font-bold text-primary">WELLORA</span>
          </Link>

          <h1 className="text-2xl font-heading font-bold text-main-text mb-1">Sign In</h1>
          <p className="text-sm text-secondary-text mb-6">Select your role to get started</p>

          {/* Role selector */}
          <div className="grid grid-cols-3 gap-2 mb-6">
            {roles.map(role => (
              <button key={role.key} type="button" onClick={() => setSelectedRole(role.key)}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-lg border text-xs font-medium transition-all ${
                  selectedRole === role.key ? 'border-primary bg-mint text-primary' : 'border-border text-secondary-text hover:border-primary/30 hover:bg-ivory'
                }`}>
                {role.icon}<span>{role.label}</span>
              </button>
            ))}
          </div>

          {/* Demo credentials */}
          <div className="bg-primary/5 border border-primary/15 rounded-lg p-3 mb-6">
            <div className="flex items-start gap-2">
              <Info size={15} className="text-primary flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-primary">Demo Credentials</p>
                <p className="text-xs text-secondary-text mt-0.5">Click to auto-fill:</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {demoCreds.map(c => (
                    <button key={c.role} type="button" onClick={() => fillDemo(c.role)}
                      className="text-xs bg-primary/10 text-primary px-2 py-1 rounded hover:bg-primary/20 transition-colors capitalize font-medium">
                      {c.role}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <FormInput label="Email Address" type="email" placeholder={`${selectedRole}@wellora.edu`}
              {...register('email')} error={errors.email?.message} required />
            <FormInput label="Password" type="password" placeholder="Enter your password"
              {...register('password')} error={errors.password?.message} required />
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" {...register('rememberMe')} className="w-4 h-4 accent-primary" />
                <span className="text-sm text-secondary-text">Remember me</span>
              </label>
              <Link to="/forgot-password" className="text-sm text-primary hover:underline">Forgot password?</Link>
            </div>
            <button type="submit" disabled={isLoading} className="btn-primary w-full">
              {isLoading ? 'Signing in…' : `Sign in as ${roles.find(r => r.key === selectedRole)?.label}`}
            </button>
          </form>

          <p className="text-sm text-center text-secondary-text mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary font-semibold hover:underline">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
