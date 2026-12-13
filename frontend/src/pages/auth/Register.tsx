import React, { useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { WelloraLogo } from '../../components/common/WelloraLogo';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { AmbientMouseGlow, SpotlightSection } from '../../components/common/MouseSpotlight';
import { FormInput, FormSelect } from '../../components/forms/FormInput';
import { toast } from '../../store/toastStore';
import { useAuthStore } from '../../store/authStore';

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name'),
  email: z.string().trim().min(1, 'Please enter your university email').email('Please enter a valid university email'),
  studentId: z.string().trim().min(4, 'Student ID must be at least 4 characters'),
  department: z.string().trim().min(1, 'Please select your department'),
  year: z.string().trim().min(1, 'Please select your year'),
  phone: z.string().trim().optional(),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/\d/, 'Password must contain at least one number'),
  confirmPassword: z.string().min(1, 'Please confirm your password'),
  agreeTerms: z.boolean().refine(v => v === true, 'You must accept the terms'),
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});
type FormData = z.infer<typeof schema>;

const TEXT_FIELDS: Array<keyof Omit<FormData, 'agreeTerms'>> = [
  'name', 'email', 'studentId', 'phone', 'department', 'year', 'password', 'confirmPassword',
];

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register: registerAccount } = useAuthStore();
  const formRef = useRef<HTMLFormElement>(null);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      email: '',
      studentId: '',
      department: '',
      year: '',
      phone: '',
      password: '',
      confirmPassword: '',
      agreeTerms: false,
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  // Synchronize browser-autofilled DOM values with React Hook Form state
  const syncDomValues = useCallback((validate = false) => {
    const formEl = formRef.current;
    if (!formEl) return;

    for (const field of TEXT_FIELDS) {
      const el = formEl.elements.namedItem(field) as HTMLInputElement | HTMLSelectElement | null;
      if (!el) continue;
      const domVal = el.value;
      const currentVal = getValues(field) ?? '';
      if (domVal !== currentVal) {
        setValue(field, domVal, { shouldValidate: validate, shouldDirty: true });
      }
    }

    const termsEl = formEl.elements.namedItem('agreeTerms') as HTMLInputElement | null;
    if (termsEl && termsEl.checked !== getValues('agreeTerms')) {
      setValue('agreeTerms', termsEl.checked, { shouldValidate: validate, shouldDirty: true });
    }
  }, [getValues, setValue]);

  useEffect(() => {
    const t1 = setTimeout(() => syncDomValues(false), 150);
    const t2 = setTimeout(() => syncDomValues(false), 600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [syncDomValues]);

  const handleAnimationStart = (e: React.AnimationEvent<HTMLFormElement>) => {
    if (e.animationName === 'wellora-autofill-start') {
      syncDomValues(true);
    }
  };

  const onSubmit = async (data: FormData) => {
    const result = await registerAccount({
      name: data.name,
      email: data.email,
      password: data.password,
      confirm_password: data.confirmPassword,
      student_id: data.studentId,
      department: data.department,
      year: data.year,
      phone: data.phone || undefined,
      agree_terms: data.agreeTerms,
    });
    if (result.success) {
      toast.success('Account created!', 'Welcome to WELLORA.');
      navigate('/student/dashboard');
    } else {
      toast.error('Registration failed', result.error);
    }
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    syncDomValues(false);
    return handleSubmit(onSubmit)(e);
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
              d="M0,620 C220,500 420,680 600,520 L600,800 L0,800 Z"
              fill="#E6E0F0"
              fillOpacity="0.16"
            />
            <circle cx="480" cy="140" r="90" fill="#EAAA00" fillOpacity="0.12" />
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

          <div className="relative z-10 my-auto py-6 space-y-6">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-marigold text-xs font-ui font-semibold mb-4">
                <Sparkles size={12} /> Student Wellness Community
              </span>
              <h2 className="text-3xl xl:text-4xl font-heading font-bold text-white leading-tight">
                Begin your calm <br />
                <span className="font-editorial text-marigold italic font-semibold tracking-normal">
                  wellness journey.
                </span>
              </h2>
              <p className="text-lavender/85 leading-relaxed mt-3 text-sm max-w-sm">
                Create your free student account to access private counselling, daily mood tracking, campus workshops, and guided self-help tools.
              </p>
            </div>

            <AbstractVisual3D variant="orbital" className="h-52" />

            <ul className="space-y-2.5 text-xs font-ui text-lavender/85">
              {[
                'Confidential university student profile',
                '24×7 live, chat, and campus appointments',
                'Personal mood & assessment progress tracking',
              ].map(point => (
                <li key={point} className="flex items-center gap-2.5">
                  <CheckCircle2 size={15} className="text-marigold flex-shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative z-10 text-lavender/50 text-xs font-ui">
            WELLORA – Student Mental Health &amp; Wellness Platform
          </p>
        </div>
      </SpotlightSection>

      {/* Right Form Card */}
      <div className="flex-1 flex items-center justify-center p-5 sm:p-8 overflow-y-auto relative z-20">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="w-full max-w-lg py-4"
        >
          <Link to="/" className="flex items-center justify-center gap-2.5 mb-7 lg:hidden">
            <div className="w-9 h-9 bg-aubergine rounded-xl flex items-center justify-center shadow-sm">
              <WelloraLogo size={20} variant="brand" />
            </div>
            <span className="font-heading font-bold text-xl text-aubergine">WELLORA</span>
          </Link>

          <div className="card p-7 sm:p-9 bg-white/95 backdrop-blur-sm shadow-3d border-ice-silver">
            <div className="text-center mb-6">
              <h1 className="text-3xl font-heading font-bold text-aubergine">Create Your Account</h1>
              <p className="text-sm text-secondary-text mt-1">
                Join the WELLORA wellness community.
              </p>
            </div>

            <form
              ref={formRef}
              noValidate
              onAnimationStart={handleAnimationStart}
              onSubmit={handleFormSubmit}
              className="space-y-4"
            >
              <FormInput
                label="Full Name"
                placeholder="Your full name"
                autoComplete="name"
                {...register('name')}
                error={errors.name?.message}
                required
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput
                  label="College / Student ID"
                  placeholder="SU2024001"
                  autoComplete="off"
                  {...register('studentId')}
                  error={errors.studentId?.message}
                  required
                />
                <FormInput
                  label="Phone Number"
                  type="tel"
                  placeholder="+1 555 000 0000"
                  autoComplete="tel"
                  {...register('phone')}
                  error={errors.phone?.message}
                />
              </div>

              <FormInput
                label="University Email"
                type="email"
                placeholder="student@university.edu"
                autoComplete="email"
                {...register('email')}
                error={errors.email?.message}
                required
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <FormSelect
                  label="Department"
                  {...register('department')}
                  error={errors.department?.message}
                  required
                  placeholder="Select department"
                  options={[
                    { value: 'Computer Science', label: 'Computer Science' },
                    { value: 'Psychology', label: 'Psychology' },
                    { value: 'Business Administration', label: 'Business Administration' },
                    { value: 'Engineering', label: 'Engineering' },
                    { value: 'Medicine', label: 'Medicine' },
                    { value: 'Arts & Humanities', label: 'Arts & Humanities' },
                    { value: 'Law', label: 'Law' },
                    { value: 'Physics', label: 'Physics' },
                    { value: 'Other', label: 'Other' },
                  ]}
                />
                <FormSelect
                  label="Year of Study"
                  {...register('year')}
                  error={errors.year?.message}
                  required
                  placeholder="Select year"
                  options={[
                    { value: '1st Year', label: '1st Year' },
                    { value: '2nd Year', label: '2nd Year' },
                    { value: '3rd Year', label: '3rd Year' },
                    { value: '4th Year', label: '4th Year' },
                    { value: 'Postgraduate', label: 'Postgraduate' },
                  ]}
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <FormInput
                  label="Password"
                  type="password"
                  placeholder="8+ chars, 1 upper, 1 num"
                  autoComplete="new-password"
                  {...register('password')}
                  error={errors.password?.message}
                  required
                />
                <FormInput
                  label="Confirm Password"
                  type="password"
                  placeholder="Repeat password"
                  autoComplete="new-password"
                  {...register('confirmPassword')}
                  error={errors.confirmPassword?.message}
                  required
                />
              </div>

              <label className="flex items-start gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  {...register('agreeTerms')}
                  className="w-4 h-4 mt-0.5 accent-aubergine flex-shrink-0 rounded"
                />
                <span className="text-xs text-secondary-text leading-relaxed">
                  I agree to the <span className="text-aubergine font-semibold">Terms of Use</span> and{' '}
                  <span className="text-aubergine font-semibold">Privacy Policy</span>.
                </span>
              </label>
              {errors.agreeTerms && <p className="form-error">{errors.agreeTerms.message}</p>}

              <button type="submit" disabled={isSubmitting} className="btn-marigold btn-lg w-full rounded-xl mt-2 group">
                {isSubmitting ? 'Creating account…' : 'Create Account'}
                {!isSubmitting && <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />}
              </button>
            </form>

            <p className="text-xs font-ui text-center text-secondary-text mt-6 pt-5 border-t border-ice-silver/70">
              Already have an account?{' '}
              <Link to="/login" className="text-aubergine font-bold hover:underline">
                Log In
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
