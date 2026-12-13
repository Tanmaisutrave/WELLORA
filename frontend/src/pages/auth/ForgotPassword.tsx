import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, KeyRound, ArrowRight, Shield, Lock, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { WelloraLogo } from '../../components/common/WelloraLogo';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { AmbientMouseGlow, SpotlightSection } from '../../components/common/MouseSpotlight';
import { FormInput } from '../../components/forms/FormInput';
import { authService } from '../../services/authService';

const schema = z.object({ email: z.string().email('Please enter a valid email address') });
type FormData = z.infer<typeof schema>;

export const ForgotPassword: React.FC = () => {
  const [sent, setSent] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await authService.forgotPassword(data.email);
    } catch {
      // Always show success to prevent email enumeration
    }
    setSent(true);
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
          <Link to="/" className="relative z-10 flex items-center gap-3 w-fit">
            <div className="w-10 h-10 bg-white/10 border border-white/15 rounded-xl flex items-center justify-center">
              <WelloraLogo size={24} variant="brand" />
            </div>
            <div>
              <span className="font-heading font-bold text-xl text-white tracking-tight block leading-none">
                WELLORA
              </span>
              <span className="text-[10px] font-ui text-lavender/75 uppercase tracking-wider">
                Account Recovery
              </span>
            </div>
          </Link>

          <div className="relative z-10 my-auto py-8 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-marigold text-xs font-ui font-semibold mb-4">
                <Sparkles size={12} /> Protected Access
              </span>
              <h2 className="text-3xl xl:text-4xl font-heading font-bold text-white leading-tight">
                Quick, private <br />
                <span className="font-editorial text-marigold italic font-semibold tracking-normal">
                  account recovery.
                </span>
              </h2>
              <p className="text-lavender/85 leading-relaxed mt-3 text-sm max-w-sm">
                We safeguard your privacy while helping you regain access to your WELLORA workspace cleanly and securely.
              </p>
            </div>

            <AbstractVisual3D variant="constellation" />

            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { icon: Shield, label: 'Privacy Safe' },
                { icon: Lock, label: 'Encrypted Tokens' },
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

      {/* Right Recovery Card */}
      <div className="flex-1 flex items-center justify-center p-6 relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-md"
        >
          <div className="text-center mb-7 lg:hidden">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 bg-aubergine rounded-xl flex items-center justify-center shadow-sm">
                <WelloraLogo size={22} variant="brand" />
              </div>
              <span className="font-heading font-bold text-2xl text-aubergine tracking-tight">WELLORA</span>
            </Link>
          </div>

          <div className="card p-8 sm:p-9 bg-white/95 backdrop-blur-sm shadow-3d border-ice-silver">
            {sent ? (
              <div className="text-center">
                <div className="w-14 h-14 rounded-2xl bg-success/10 text-success flex items-center justify-center mx-auto mb-5">
                  <CheckCircle2 size={30} />
                </div>
                <h1 className="text-2xl font-heading font-bold text-aubergine mb-2">Check your email</h1>
                <p className="text-sm text-secondary-text leading-relaxed mb-7">
                  If an account exists with that email address, you will receive a password reset link shortly.
                </p>
                <Link to="/login" className="btn-marigold btn-lg w-full rounded-xl">
                  <ArrowLeft size={16} /> Return to Log In
                </Link>
              </div>
            ) : (
              <>
                <div className="w-12 h-12 rounded-2xl bg-lavender text-aubergine flex items-center justify-center mb-5">
                  <KeyRound size={22} />
                </div>
                <h1 className="text-2xl font-heading font-bold text-aubergine mb-1.5">
                  Reset your password
                </h1>
                <p className="text-sm text-secondary-text leading-relaxed mb-6">
                  Enter your university email address and we&apos;ll send you instructions to reset your password.
                </p>
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <FormInput
                    label="Email Address"
                    type="email"
                    placeholder="student@university.edu"
                    autoComplete="email"
                    {...register('email')}
                    error={errors.email?.message}
                    required
                  />
                  <button type="submit" disabled={isSubmitting} className="btn-marigold btn-lg w-full rounded-xl group">
                    {isSubmitting ? 'Sending…' : 'Send Reset Link'}
                    {!isSubmitting && <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
                  </button>
                </form>
                <p className="text-center mt-6 pt-5 border-t border-ice-silver/70">
                  <Link
                    to="/login"
                    className="text-xs font-ui font-semibold text-aubergine hover:text-mocha hover:underline inline-flex items-center justify-center gap-1.5"
                  >
                    <ArrowLeft size={14} /> Back to Log In
                  </Link>
                </p>
              </>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
