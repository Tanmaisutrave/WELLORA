import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Phone, Mail, MapPin, AlertTriangle, CheckCircle2, Clock, ShieldAlert, Send, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { FormInput, FormSelect, FormTextarea } from '../../components/forms/FormInput';
import { toast } from '../../store/toastStore';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { contactService } from '../../services/contactService';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { TiltCard } from '../../components/common/TiltCard';
import { SpotlightSection } from '../../components/common/MouseSpotlight';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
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
      {/* Interactive Editorial Header with 3D Constellation Visual */}
      <SpotlightSection
        tone="lavender"
        showGridReveal
        className="overflow-hidden bg-gradient-to-b from-lavender-light via-ivory to-ivory pt-16 pb-12 px-6 border-b border-ice-silver/70"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-8 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-ice-silver text-aubergine text-xs font-ui font-semibold mb-4 shadow-sm">
              <Sparkles size={13} className="text-marigold-600" />
              Support &amp; Enquiries
            </span>
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-aubergine">
              Get in <span className="font-editorial italic font-semibold text-aubergine-600">Touch</span>
            </h1>
            <p className="mt-3 text-base sm:text-lg text-secondary-text max-w-2xl leading-relaxed">
              Have a question, suggestion, or need guidance on campus support? Reach out to the WELLORA team anytime.
            </p>
          </motion.div>
          <div className="lg:col-span-5">
            <AbstractVisual3D variant="constellation" />
          </div>
        </div>
      </SpotlightSection>

      {/* Emergency Notice */}
      <section className="bg-error/8 border-b border-error/20 py-4 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <AlertTriangle size={20} className="text-error flex-shrink-0 mt-0.5 sm:mt-0" />
            <p className="text-xs sm:text-sm text-main-text">
              <strong>In an immediate crisis?</strong> Please call local emergency services (999 / 911). This platform does not provide emergency clinical response.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-ui font-bold text-error flex-shrink-0">
            <Phone size={14} /> Demo Crisis Line: +1 (555) 911-HELP
          </span>
        </div>
      </section>

      {/* Main Contact Split */}
      <section className="section">
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-start">
          {/* Left: Direct Contacts & Campus Locations */}
          <div className="lg:col-span-5 space-y-6">
            <div className="grid gap-4">
              {[
                { icon: Mail, label: 'Email', value: 'support@wellora.edu', sub: 'Response within 1–2 working days' },
                { icon: Phone, label: 'Wellbeing Line', value: '+1 (555) 100-5000', sub: 'Main student support desk' },
                { icon: Clock, label: 'Support Hours', value: 'Mon – Sat, 9:00 AM – 6:00 PM', sub: '24×7 digital self-help & live portal' },
              ].map((item, idx) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <TiltCard className="card p-5 flex items-start gap-4 bg-white">
                    <div className="w-11 h-11 rounded-xl bg-lavender text-aubergine flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105">
                      <item.icon size={19} />
                    </div>
                    <div>
                      <p className="text-xs font-ui font-semibold uppercase tracking-wider text-secondary-text">
                        {item.label}
                      </p>
                      <p className="text-sm font-ui font-bold text-aubergine mt-0.5">{item.value}</p>
                      <p className="text-xs text-secondary-text mt-0.5">{item.sub}</p>
                    </div>
                  </TiltCard>
                </motion.div>
              ))}
            </div>

            <div>
              <h2 className="text-xl font-heading font-bold text-aubergine mb-4">
                Campus Counselling Locations
              </h2>
              {loadingLocs ? (
                <LoadingSkeleton rows={2} />
              ) : errLocs ? (
                <ApiErrorState error={errLocs} onRetry={refetchLocs} />
              ) : locations.length === 0 ? (
                <div className="card-lavender p-5 text-xs text-secondary-text">
                  No campus locations listed at the moment.
                </div>
              ) : (
                <div className="space-y-3">
                  {locations.map(loc => (
                    <TiltCard key={loc.id} maxTilt={4} className="card p-5 bg-white">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-marigold-100 text-marigold-800 flex items-center justify-center flex-shrink-0">
                          <MapPin size={16} />
                        </div>
                        <div>
                          <p className="text-sm font-ui font-bold text-aubergine">{loc.name}</p>
                          <p className="text-xs text-secondary-text mt-0.5">
                            {loc.building}, {loc.floor}, {loc.room}
                          </p>
                          <p className="text-xs text-secondary-text mt-1">{loc.hours}</p>
                          <p className="text-xs font-ui font-medium text-mocha mt-1">{loc.phone}</p>
                        </div>
                      </div>
                    </TiltCard>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Contact Form */}
          <div className="lg:col-span-7">
            {submittedRef !== null ? (
              <div className="card p-10 text-center bg-white shadow-3d">
                <div className="w-16 h-16 rounded-2xl bg-success/10 text-success flex items-center justify-center mx-auto mb-5">
                  <CheckCircle2 size={34} />
                </div>
                <h2 className="text-2xl font-heading font-bold text-aubergine mb-2">
                  Message Received
                </h2>
                <p className="text-sm text-secondary-text max-w-md mx-auto leading-relaxed">
                  Thank you for getting in touch (Reference <strong className="text-aubergine">#{submittedRef}</strong>). A team member will respond within 1–2 working days.
                </p>
                <button
                  onClick={() => { setSubmittedRef(null); setSubmitError(null); }}
                  className="btn-secondary mt-7 rounded-full"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                noValidate
                onSubmit={handleSubmit(onSubmit)}
                className="card p-7 sm:p-9 bg-white space-y-5 shadow-3d border-ice-silver"
              >
                <div>
                  <h2 className="text-2xl font-heading font-bold text-aubergine">Send us a Message</h2>
                  <p className="text-sm text-secondary-text mt-1">
                    Complete the form below and our campus wellbeing coordinators will reply promptly.
                  </p>
                </div>

                <div className="bg-marigold-50 border border-marigold-200 rounded-xl p-3.5 flex items-start gap-2.5">
                  <ShieldAlert size={16} className="text-marigold-700 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-secondary-text leading-relaxed">
                    Please <strong className="text-aubergine">do not</strong> include emergency requests or confidential clinical details in this general enquiry form.
                  </p>
                </div>

                {submitError && (
                  <div className="bg-error/10 border border-error/25 rounded-xl p-3.5 text-xs text-error font-medium">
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
                <button type="submit" disabled={isSubmitting} className="btn-marigold btn-lg w-full rounded-xl">
                  <Send size={16} />
                  {isSubmitting ? 'Sending Message...' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
