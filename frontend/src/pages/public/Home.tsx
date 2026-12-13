import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight, Video, MessageSquare, Users, BookOpen, BarChart2,
  GraduationCap, Award, CheckCircle2, ChevronDown,
  Shield, Clock, Sparkles, HeartHandshake, Phone, MapPin, ArrowUpRight
} from 'lucide-react';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { TiltCard } from '../../components/common/TiltCard';
import { SpotlightSection } from '../../components/common/MouseSpotlight';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import { resourceService } from '../../services/resourceService';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
};

const stagger = {
  show: { transition: { staggerChildren: 0.08 } },
};

const quickDock = [
  { icon: MessageSquare, label: 'Counselling', sub: 'Live & chat', to: '/services' },
  { icon: BarChart2, label: 'Mood Tracker', sub: 'Daily check-ins', to: '/services' },
  { icon: Sparkles, label: 'Assessments', sub: 'Guided insights', to: '/services' },
  { icon: GraduationCap, label: 'Workshops', sub: 'Campus groups', to: '/services' },
  { icon: BookOpen, label: 'Self-Help', sub: 'Resource library', to: '/resources' },
];

const services = [
  {
    icon: Video,
    tag: 'Audio & Video',
    label: '24×7 Live Counselling',
    desc: 'Connect with an accredited counsellor around the clock via private audio or video.',
    to: '/services',
  },
  {
    icon: MessageSquare,
    tag: 'Private Thread',
    label: 'Chat Counselling',
    desc: 'Text-based support at your own pace in a calm, confidential workspace.',
    to: '/services',
  },
  {
    icon: Users,
    tag: 'On Campus',
    label: 'Face-to-Face Care',
    desc: 'Schedule in-person appointments at campus wellbeing centres near you.',
    to: '/services',
  },
  {
    icon: BarChart2,
    tag: 'Daily Tracking',
    label: 'Mood & Assessments',
    desc: 'Daily check-ins and validated wellbeing reflections with personal trend insights.',
    to: '/services',
  },
  {
    icon: GraduationCap,
    tag: 'Group Sessions',
    label: 'Workshops & Groups',
    desc: 'Interactive campus and online sessions on exam stress, sleep, and resilience.',
    to: '/services',
  },
  {
    icon: Award,
    tag: 'Skill Modules',
    label: 'Specialised Trainings',
    desc: 'Structured programmes in mental health literacy and peer support skills.',
    to: '/services',
  },
];

const steps = [
  { step: '01', title: 'Create Account', desc: 'Sign up with your university details and set up your confidential profile.' },
  { step: '02', title: 'Explore Services', desc: 'Choose counselling, assessments, workshops, or self-help tools.' },
  { step: '03', title: 'Get Support', desc: 'Connect with qualified counsellors online or on campus at your pace.' },
  { step: '04', title: 'Stay Well', desc: 'Track your daily mood, complete activities, and build balanced habits.' },
];

const benefits = [
  'Strictly confidential student space',
  'Available 24 hours, 7 days a week',
  'Accredited campus & online counsellors',
  'No waitlists for chat & self-help tools',
  'Personalised mood & progress tracking',
  'Workshops and certified skill trainings',
];

const faqs = [
  {
    q: 'Is WELLORA confidential?',
    a: 'Yes. Counselling sessions, mood logs, and personal records are kept private in accordance with university ethical standards and data protection policies.',
  },
  {
    q: 'How quickly can I access support?',
    a: '24×7 Live Counselling and self-help tools are accessible immediately after signing in. Scheduled chat and face-to-face appointments depend on counsellor availability.',
  },
  {
    q: 'Who can register on WELLORA?',
    a: 'All currently enrolled students can create an account using their university email and student ID.',
  },
  {
    q: 'What if I am experiencing an immediate crisis?',
    a: 'If you are in immediate danger, contact your local emergency services (911 / 999 / 112). WELLORA is a campus wellness demonstration platform and does not replace emergency clinical response.',
  },
];

export const Home: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [activeStep, setActiveStep] = useState<number>(0);
  const prefersReduced = useReducedMotion();
  const heroRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroVisualY = useTransform(scrollYProgress, [0, 1], [0, prefersReduced ? 0 : 42]);

  const { data: counsellors = [] } = useApi(() => counsellorService.listAll(), []);
  const { data: locations = [] } = useApi(() => counsellorService.getLocations(), []);
  const { data: resourceData } = useApi(() => resourceService.list({ page_size: 1 }), []);

  const availableNow = counsellors.filter(c => c.availabilityStatus === 'available').length;
  const totalResources = resourceData?.total ?? resourceData?.items?.length ?? 0;

  return (
    <div className="bg-ivory">
      {/* Interactive 3D Editorial Hero with Mouse-Follow Spotlight */}
      <div ref={heroRef}>
        <SpotlightSection
          tone="dark"
          showGridReveal
          className="bg-aubergine-radial text-white overflow-hidden pt-12 pb-24 sm:pt-16 sm:pb-28"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 520"
            className="absolute inset-0 w-full h-full opacity-20 pointer-events-none"
            preserveAspectRatio="none"
          >
            <path
              d="M0,360 C320,220 560,460 920,260 C1180,120 1320,220 1440,140 L1440,520 L0,520 Z"
              fill="#E6E0F0"
              fillOpacity="0.18"
            />
            <path
              d="M0,160 C280,280 620,60 980,220 C1200,320 1350,180 1440,220"
              fill="none"
              stroke="#EAAA00"
              strokeWidth="2"
              strokeOpacity="0.35"
            />
          </svg>

          <div className="relative max-w-7xl mx-auto px-6">
            <div className="grid lg:grid-cols-12 gap-12 items-center">
              <motion.div
                initial="hidden"
                animate="show"
                variants={stagger}
                className="lg:col-span-7"
              >
                <motion.div
                  variants={fadeUp}
                  className="inline-flex items-center gap-2 bg-white/10 border border-white/15 backdrop-blur-sm text-lavender text-xs font-ui font-semibold px-3.5 py-1.5 rounded-full mb-6"
                >
                  <Sparkles size={13} className="text-marigold" />
                  <span>For Students, By a Wellness Community</span>
                </motion.div>

                <motion.h1
                  variants={fadeUp}
                  className="text-4xl sm:text-5xl lg:text-6xl font-heading font-bold text-white leading-[1.08] tracking-[-0.03em]"
                >
                  Your Campus <br />
                  <span className="font-editorial text-marigold italic font-semibold tracking-normal">
                    Wellness
                  </span>{' '}
                  Companion
                </motion.h1>

                <motion.p
                  variants={fadeUp}
                  className="mt-6 text-base sm:text-lg text-lavender/85 max-w-xl leading-relaxed"
                >
                  A unified platform to support your mental well-being, academic balance, and personal growth throughout your university journey.
                </motion.p>

                <motion.div variants={fadeUp} className="flex flex-wrap gap-3.5 mt-9">
                  <Link to="/register" className="btn-marigold btn-lg rounded-full px-7 group">
                    Get Started
                    <ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-1" />
                  </Link>
                  <Link
                    to="/how-it-works"
                    className="btn border border-white/25 bg-white/8 text-white hover:bg-white/15 btn-lg rounded-full px-7"
                  >
                    How It Works
                  </Link>
                </motion.div>

                <motion.div
                  variants={fadeUp}
                  className="flex flex-wrap items-center gap-x-7 gap-y-3 mt-10 pt-7 border-t border-white/12"
                >
                  {[
                    { icon: Clock, text: '24×7 Support Access' },
                    { icon: Shield, text: 'Private & Confidential' },
                    { icon: HeartHandshake, text: 'University-Aligned Care' },
                  ].map(item => (
                    <div key={item.text} className="flex items-center gap-2 text-lavender/90">
                      <item.icon size={15} className="text-marigold" />
                      <span className="text-xs sm:text-sm font-ui font-medium">{item.text}</span>
                    </div>
                  ))}
                </motion.div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 14 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
                style={{ y: heroVisualY }}
                className="lg:col-span-5"
              >
                <AbstractVisual3D variant="hero" />
              </motion.div>
            </div>
          </div>
        </SpotlightSection>
      </div>

      {/* Overlapping Quick-Access 3D Dock */}
      <section className="relative z-10 -mt-12 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {quickDock.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.25 + idx * 0.05 }}
              >
                <Link to={item.to} className="block h-full">
                  <TiltCard
                    maxTilt={7}
                    className="card p-4 text-center bg-white/95 backdrop-blur-md hover:border-marigold/60 h-full"
                  >
                    <div className="w-10 h-10 mx-auto rounded-xl bg-lavender text-aubergine flex items-center justify-center mb-2.5 transition-all duration-300 group-hover:scale-110 group-hover:bg-aubergine group-hover:text-marigold shadow-sm">
                      <item.icon size={18} />
                    </div>
                    <p className="text-xs font-ui font-bold text-aubergine">{item.label}</p>
                    <p className="text-[11px] font-ui text-secondary-text mt-0.5">{item.sub}</p>
                  </TiltCard>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive 3D Service Cards */}
      <section className="section">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.45 }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12"
          >
            <div>
              <p className="text-xs font-ui font-bold uppercase tracking-widest text-mocha mb-2">
                Comprehensive Care
              </p>
              <h2 className="section-title mb-0">Everything You Need for Your Wellbeing</h2>
            </div>
            <Link to="/services" className="btn-secondary btn-sm rounded-full self-start md:self-auto group">
              View All Services
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {services.map((s, idx) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.18 }}
                transition={{ duration: 0.45, delay: idx * 0.06 }}
              >
                <Link to={s.to} className="block h-full">
                  <TiltCard maxTilt={6} className="card p-7 h-full bg-white flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <div className="w-12 h-12 rounded-2xl bg-lavender text-aubergine flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:-rotate-3 group-hover:bg-aubergine group-hover:text-marigold shadow-sm">
                          <s.icon size={22} />
                        </div>
                        <span className="px-2.5 py-1 rounded-full bg-lavender-light text-mocha text-[11px] font-ui font-semibold">
                          {s.tag}
                        </span>
                      </div>
                      <h3 className="text-lg font-heading font-bold text-aubergine mb-2">{s.label}</h3>
                      <p className="text-sm text-secondary-text leading-relaxed">{s.desc}</p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-ice-silver/70 flex items-center justify-between text-xs font-ui font-semibold text-aubergine">
                      <span>Explore pathway</span>
                      <ArrowUpRight
                        size={15}
                        className="text-mocha transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </div>
                  </TiltCard>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 24x7 Care & Live Backend Directory Snapshot */}
      <SpotlightSection
        tone="lavender"
        showGridReveal
        className="py-20 px-6 bg-white border-y border-ice-silver/80 overflow-hidden"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.5 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-marigold-100 text-marigold-800 text-xs font-ui font-semibold mb-4">
              <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
              Always Here for Students
            </span>
            <h2 className="section-title">Support That Fits Around Student Life</h2>
            <p className="text-secondary-text leading-relaxed mb-7">
              Academic deadlines and personal pressures don&apos;t keep office hours. WELLORA gives you calm, confidential access to counsellors, guided self-help tools, and campus workshops whenever you need them.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-8">
              {benefits.map(b => (
                <div key={b} className="flex items-start gap-2.5">
                  <CheckCircle2 size={16} className="text-success flex-shrink-0 mt-0.5" />
                  <span className="text-sm text-main-text">{b}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/login" className="btn-primary rounded-full group">
                Open Student Portal
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link to="/impact" className="btn-outline rounded-full">
                View Our Impact
              </Link>
            </div>
          </motion.div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            {[
              {
                label: 'Active Counsellors',
                value: counsellors.length > 0 ? String(counsellors.length) : 'Verified',
                sub: availableNow > 0 ? `${availableNow} currently available` : 'University directory',
                icon: Users,
              },
              {
                label: 'Campus Centres',
                value: locations.length > 0 ? String(locations.length) : 'On-Campus',
                sub: 'In-person consultation rooms',
                icon: MapPin,
              },
              {
                label: 'Wellness Guides',
                value: totalResources > 0 ? String(totalResources) : 'Curated',
                sub: 'Articles, guides & worksheets',
                icon: BookOpen,
              },
              {
                label: 'Support Availability',
                value: '24×7',
                sub: 'Live & chat care pathways',
                icon: Clock,
              },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
              >
                <TiltCard tone="lavender" maxTilt={6} className="card-lavender p-6 h-full">
                  <div className="w-10 h-10 rounded-xl bg-white text-aubergine flex items-center justify-center mb-4 shadow-sm transition-transform duration-300 group-hover:scale-110">
                    <stat.icon size={18} />
                  </div>
                  <p className="text-2xl sm:text-3xl font-heading font-bold text-aubergine">{stat.value}</p>
                  <p className="text-xs font-ui font-semibold text-aubergine mt-1">{stat.label}</p>
                  <p className="text-[11px] text-secondary-text mt-1">{stat.sub}</p>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </SpotlightSection>

      {/* Interactive How WELLORA Works Journey Preview */}
      <section className="section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-ui font-bold uppercase tracking-widest text-mocha mb-2">
              Getting Started
            </p>
            <h2 className="section-title">How WELLORA Works</h2>
            <p className="section-subtitle mx-auto">
              Four clear steps from registration to ongoing daily wellbeing.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {steps.map((s, idx) => {
              const isSelected = activeStep === idx;
              return (
                <motion.div
                  key={s.step}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.4, delay: idx * 0.06 }}
                  onMouseEnter={() => setActiveStep(idx)}
                  onClick={() => setActiveStep(idx)}
                >
                  <TiltCard
                    maxTilt={5}
                    className={`card p-6 h-full cursor-pointer transition-colors duration-300 ${
                      isSelected
                        ? 'bg-lavender-light/80 border-aubergine/35 shadow-card-hover'
                        : 'bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-heading text-4xl font-bold text-marigold-600">
                        {s.step}
                      </span>
                      <span
                        className={`w-2.5 h-2.5 rounded-full transition-colors ${
                          isSelected ? 'bg-aubergine' : 'bg-ice-silver'
                        }`}
                      />
                    </div>
                    <h3 className="text-lg font-heading font-bold text-aubergine mb-2">{s.title}</h3>
                    <p className="text-sm text-secondary-text leading-relaxed">{s.desc}</p>
                  </TiltCard>
                </motion.div>
              );
            })}
          </div>
          <div className="text-center mt-10">
            <Link to="/how-it-works" className="btn-secondary rounded-full group">
              Explore Full Journey
              <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Smooth Animated FAQ */}
      <section className="py-16 px-6 bg-white border-t border-ice-silver/80">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-10">
            <p className="text-xs font-ui font-bold uppercase tracking-widest text-mocha mb-2">
              Clarity &amp; Trust
            </p>
            <h2 className="section-title">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={faq.q}
                  className={`card overflow-hidden transition-colors duration-200 ${
                    isOpen ? 'border-aubergine/25 shadow-card-hover' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-lavender-light/50 transition-colors"
                  >
                    <span className="text-sm font-ui font-semibold text-aubergine pr-4">{faq.q}</span>
                    <ChevronDown
                      size={17}
                      className={`flex-shrink-0 transition-transform duration-300 ${
                        isOpen ? 'rotate-180 text-aubergine' : 'text-secondary-text'
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                        className="overflow-hidden"
                      >
                        <div className="px-6 pb-5 border-t border-ice-silver/60">
                          <p className="text-sm text-secondary-text leading-relaxed mt-3.5">{faq.a}</p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Spotlight CTA Banner */}
      <SpotlightSection tone="dark" showGridReveal className="py-20 px-6 bg-aubergine-radial text-white overflow-hidden">
        <div className="max-w-3xl mx-auto text-center">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto mb-5 text-marigold shadow-card">
            <Phone size={22} />
          </div>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
            Ready to take the first{' '}
            <span className="font-editorial italic text-marigold font-semibold">calm</span> step?
          </h2>
          <p className="text-lavender/85 mb-8 max-w-xl mx-auto">
            Create your private WELLORA student account to explore counselling, mood tracking, workshops, and guided resources.
          </p>
          <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
            <Link to="/register" className="btn-marigold btn-lg rounded-full group">
              Create Your Account
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-1" />
            </Link>
            <Link to="/contact" className="btn border border-white/25 bg-white/5 text-white hover:bg-white/12 btn-lg rounded-full">
              Contact Support
            </Link>
          </div>
        </div>
      </SpotlightSection>
    </div>
  );
};
