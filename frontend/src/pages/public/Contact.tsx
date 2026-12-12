import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Phone, Mail, MapPin, AlertTriangle, CheckCircle, Clock, ShieldAlert } from 'lucide-react';
import { FormInput, FormSelect, FormTextarea } from '../../components/forms/FormInput';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { contactService } from '../../services/contactService';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import type { CampusLocation } from '../../types';

const schema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(150, 'Name must not exceed 150 characters'),
  email: z.string().trim().min(1, 'Please enter your email').email('Please enter a valid email'),
  phone: z.string().trim().max(40, 'Phone number is too long').optional().refine(
    (v) => !v || /^[0-9+\-()\s.]{5,40}$/.test(v),
    'Please enter a valid phone number'
  ),
  subject: z.string().trim().min(1, 'Please select a subject').max(100, 'Subject is too long'),
  message: z.string().trim().min(20, 'Please write at least 20 characters').max(2000, 'Message must not exceed 2000 characters'),
});

type FormData = z.infer<typeof schema>;

function extractError(err: unknown): string {
  const status = (err as { response?: { status?: number } })?.response?.status;
  if (status === 429) {
    return 'Too many enquiries sent. Please wait a minute before trying again.';
  }
  const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const msgs = detail
      .map((item) => (typeof item === 'object' && item && 'msg' in item ? String((item as { msg: unknown }).msg) : ''))
      .filter(Boolean);
    if (msgs.length > 0) return msgs.join(' ');
  }
  return 'Could not send your message. Please try again.';
}

export const Contact: React.FC = () => {
  const [submittedRef, setSubmittedRef] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { data: locations = [], isLoading: loadingLocs, error: errLocs, refetch: refetchLocs } =
    useApi<CampusLocation[]>(() => counsellorService.getLocations(), []);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  });

  const onSubmit = async (data: FormData) => {
    setSubmitError(null);
    try {
      const res = await contactService.submit({
        name: data.name,
        email: data.email,
        phone: data.phone || undefined,
        subject: data.subject,
        message: data.message,
      });
      setSubmittedRef(res.id);
      reset();
      toast.success('Message sent', "We'll get back to you within 1–2 working days.");
    } catch (err: unknown) {
      const msg = extractError(err);
      setSubmitError(msg);
      toast.error('Submission failed', msg);
    }
  };

  return (
    <div className="bg-ivory">
      {/* Hero */}
      <section className="bg-primary py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-heading font-bold text-white mb-5">Contact & Support</h1>
          <p className="text-lg text-white/70 max-w-2xl mx-auto">
            Get in touch with the WELLORA team, or find the right support for your situation.
          </p>
        </div>
      </section>

      {/* Emergency Banner */}
      <section className="bg-error/10 border-b border-error/20 py-5 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-start gap-4">
            <AlertTriangle size={22} className="text-error flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-main-text">If you are in immediate danger or crisis</p>
              <p className="text-sm text-secondary-text mt-1">
                Please call your local emergency services immediately (999 / 911). This is a demonstration platform.{' '}
                <strong>It does not provide real emergency response.</strong>
              </p>
              <div className="flex flex-wrap gap-4 mt-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-error">
                  <Phone size={15} />
                  Demo Crisis Line: +1 (555) 911-HELP
                </div>
                <div className="flex items-center gap-2 text-sm text-secondary-text">
                  <Clock size={15} />
                  Available 24×7 (demo only)
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-2 gap-12">
          {/* Contact Form */}
          <div>
            <h2 className="text-2xl font-heading font-bold text-main-text mb-2">Send a Message</h2>
            <p className="text-secondary-text mb-6">
              Have a question about WELLORA or our services? Use this form and we'll respond within 1–2 working days.
            </p>

            {submittedRef !== null ? (
              <div className="card p-8 text-center">
                <CheckCircle size={40} className="text-success mx-auto mb-4" />
                <h3 className="font-heading font-bold text-main-text mb-2">Message Received</h3>
                <p className="text-sm text-secondary-text">
                  Thank you for getting in touch (Reference #{submittedRef}). A member of our team will respond within 1–2 working days.
                </p>
                <button
                  onClick={() => { setSubmittedRef(null); setSubmitError(null); }}
                  className="btn-secondary mt-6"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form noValidate onSubmit={handleSubmit(onSubmit)} className="card p-6 space-y-4">
                <div className="bg-warning/5 border border-warning/20 rounded-lg p-3 flex items-start gap-2.5">
                  <ShieldAlert size={16} className="text-warning flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-secondary-text leading-relaxed">
                    Please <strong>do not</strong> include emergency crisis requests or confidential medical/clinical information in this general enquiry form.
                  </p>
                </div>

                {submitError && (
                  <div className="bg-error/10 border border-error/25 rounded-lg p-3 text-xs text-error font-medium">
                    {submitError}
                  </div>
                )}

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
                    label="Email Address"
                    type="email"
                    placeholder="your.email@university.edu"
                    autoComplete="email"
                    {...register('email')}
                    error={errors.email?.message}
                    required
                  />
                  <FormInput
                    label="Phone (optional)"
                    type="tel"
                    placeholder="+1 555 000 0000"
                    autoComplete="tel"
                    {...register('phone')}
                    error={errors.phone?.message}
                  />
                </div>
                <FormSelect
                  label="Subject"
                  {...register('subject')}
                  error={errors.subject?.message}
                  required
                  options={[
                    { value: 'general', label: 'General Enquiry' },
                    { value: 'counselling', label: 'Counselling Services' },
                    { value: 'workshops', label: 'Workshops & Events' },
                    { value: 'technical', label: 'Technical Support' },
                    { value: 'feedback', label: 'Feedback or Complaint' },
                    { value: 'referral', label: 'Support Signposting' },
                  ]}
                  placeholder="Select a subject"
                />
                <FormTextarea
                  label="Message"
                  placeholder="Tell us how we can help..."
                  rows={5}
                  {...register('message')}
                  error={errors.message?.message}
                  hint="Minimum 20 characters, maximum 2,000 characters."
                  required
                />
                <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>

          {/* Contact Info */}
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-heading font-bold text-main-text mb-6">University Support Contacts</h2>
              <div className="space-y-4">
                {[
                  { icon: Phone, label: 'Main Wellbeing Line', value: '+1 (555) 100-5000', sub: 'Mon–Fri, 8:30 AM – 6:00 PM' },
                  { icon: Mail, label: 'Email Support', value: 'wellbeing@university.edu', sub: 'Response within 1–2 working days' },
                  { icon: Phone, label: 'Demo Crisis Line', value: '+1 (555) 911-HELP', sub: '24×7 — Demo only, not a real service' },
                ].map(item => (
                  <div key={item.label} className="card p-4 flex gap-4">
                    <div className="w-10 h-10 bg-mint rounded-lg flex items-center justify-center flex-shrink-0">
                      <item.icon size={18} className="text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-main-text">{item.label}</p>
                      <p className="text-sm text-primary font-medium">{item.value}</p>
                      <p className="text-xs text-secondary-text mt-0.5">{item.sub}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Campus Locations */}
            <div>
              <h3 className="font-heading font-semibold text-main-text mb-4">Campus Counselling Locations</h3>
              {loadingLocs ? (
                <LoadingSkeleton rows={2} />
              ) : errLocs ? (
                <ApiErrorState error={errLocs} onRetry={refetchLocs} />
              ) : (
                <div className="space-y-3">
                  {locations.map(loc => (
                    <div key={loc.id} className="card p-4">
                      <div className="flex items-start gap-3">
                        <MapPin size={16} className="text-teal flex-shrink-0 mt-0.5" />
                        <div>
                          <p className="text-sm font-semibold text-main-text">{loc.name}</p>
                          <p className="text-xs text-secondary-text">{loc.building}, {loc.floor}, {loc.room}</p>
                          <p className="text-xs text-secondary-text mt-1">{loc.hours}</p>
                          <p className="text-xs text-primary mt-1">{loc.phone}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
