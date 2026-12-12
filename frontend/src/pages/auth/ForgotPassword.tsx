import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle, ArrowLeft } from 'lucide-react';
import { WelloraLogo } from '../../components/common/WelloraLogo';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
    <div className="min-h-screen bg-ivory flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 mb-6">
            <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
              <WelloraLogo size={21} className="text-white" />
            </div>
            <span className="font-heading font-bold text-xl text-primary">WELLORA</span>
          </Link>
        </div>
        <div className="card p-8">
          {sent ? (
            <div className="text-center">
              <CheckCircle size={44} className="text-success mx-auto mb-4" />
              <h2 className="text-xl font-heading font-bold text-main-text mb-2">Check your email</h2>
              <p className="text-sm text-secondary-text mb-6">
                If an account exists with that email address, you will receive a password reset link.
              </p>
              <Link to="/login" className="btn-primary w-full inline-flex justify-center items-center gap-2">
                <ArrowLeft size={16} />Return to Sign In
              </Link>
            </div>
          ) : (
            <>
              <h1 className="text-xl font-heading font-bold text-main-text mb-1">Reset your password</h1>
              <p className="text-sm text-secondary-text mb-6">
                Enter your university email address and we'll send you a link to reset your password.
              </p>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <FormInput label="Email Address" type="email" placeholder="student@university.edu"
                  {...register('email')} error={errors.email?.message} required />
                <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                  {isSubmitting ? 'Sending…' : 'Send Reset Link'}
                </button>
              </form>
              <p className="text-center mt-5">
                <Link to="/login" className="text-sm text-primary hover:underline flex items-center justify-center gap-1">
                  <ArrowLeft size={14} />Back to Sign In
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
