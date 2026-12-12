import React, { useEffect, useRef, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { WelloraLogo } from '../../components/common/WelloraLogo';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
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
    <div className="min-h-screen bg-ivory flex">
      <div className="hidden lg:flex lg:w-5/12 bg-primary flex-col justify-between p-12">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center">
            <WelloraLogo size={22} className="text-white" />
          </div>
          <span className="font-heading font-bold text-xl text-white">WELLORA</span>
        </Link>
        <div>
          <h2 className="text-3xl font-heading font-bold text-white mb-4">Start your wellbeing journey</h2>
          <p className="text-white/60 leading-relaxed">Create your free WELLORA account to access counselling, workshops, self-help tools, and your personal wellbeing dashboard.</p>
        </div>
        <p className="text-white/30 text-xs">WELLORA – University Mental Health Platform</p>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-md py-8">
          <Link to="/" className="flex items-center gap-2 mb-8 lg:hidden">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <WelloraLogo size={19} className="text-white" />
            </div>
            <span className="font-heading font-bold text-primary">WELLORA</span>
          </Link>

          <h1 className="text-2xl font-heading font-bold text-main-text mb-1">Create Account</h1>
          <p className="text-sm text-secondary-text mb-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary font-semibold hover:underline">Sign in</Link>
          </p>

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
            <FormInput
              label="University Email"
              type="email"
              placeholder="student@university.edu"
              autoComplete="email"
              {...register('email')}
              error={errors.email?.message}
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <FormInput
                label="Student ID"
                placeholder="SU2024001"
                autoComplete="off"
                {...register('studentId')}
                error={errors.studentId?.message}
                required
              />
              <FormInput
                label="Phone"
                type="tel"
                placeholder="+1 555 000 0000"
                autoComplete="tel"
                {...register('phone')}
                error={errors.phone?.message}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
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
            <FormInput
              label="Password"
              type="password"
              placeholder="Minimum 8 characters, 1 uppercase, 1 number"
              autoComplete="new-password"
              {...register('password')}
              error={errors.password?.message}
              required
            />
            <FormInput
              label="Confirm Password"
              type="password"
              placeholder="Repeat your password"
              autoComplete="new-password"
              {...register('confirmPassword')}
              error={errors.confirmPassword?.message}
              required
            />

            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" {...register('agreeTerms')} className="w-4 h-4 mt-0.5 accent-primary flex-shrink-0" />
              <span className="text-xs text-secondary-text">
                I agree to the <span className="text-primary">Terms of Use</span> and <span className="text-primary">Privacy Policy</span>.
              </span>
            </label>
            {errors.agreeTerms && <p className="form-error">{errors.agreeTerms.message}</p>}

            <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
              {isSubmitting ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
