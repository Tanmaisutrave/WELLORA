import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  UserPlus, Compass, MessageCircleHeart, Sparkles,
  ArrowRight, ShieldCheck, Clock, CheckCircle2, Calendar, BookOpen
} from 'lucide-react';
import { TiltCard } from '../../components/common/TiltCard';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { SpotlightSection } from '../../components/common/MouseSpotlight';

const journeySteps = [
  {
    step: '01',
    title: 'Create Account',
    subtitle: 'Private & verified onboarding',
    desc: 'Sign up with your university email and student details in under two minutes. Your profile and preferences remain strictly confidential.',
    icon: UserPlus,
    badge: '2-Min Setup',
    highlights: ['University email verification', 'Role-protected access', 'Custom privacy controls'],
    cta: 'Create Student Account',
    to: '/register',
  },
  {
    step: '02',
    title: 'Explore Services',
    subtitle: 'Find what fits today',
    desc: 'Browse 24×7 live support, chat counselling, campus face-to-face bookings, self-help guides, workshops, and certified trainings.',
    icon: Compass,
    badge: '7 Care Pillars',
    highlights: ['Self-help & breathing exercises', 'Mood & wellbeing assessments', 'Group workshops & trainings'],
    cta: 'Browse Services',
    to: '/services',
  },
  {
    step: '03',
    title: 'Get Support',
    subtitle: 'Connect with accredited care',
    desc: 'Book a slot with an accredited counsellor or start a private chat session—in-person on campus or online at your convenience.',
    icon: MessageCircleHeart,
    badge: '24×7 Available',
    highlights: ['Real-time slot availability', 'Private counsellor chat', 'Campus wellbeing centres'],
    cta: 'Open Student Portal',
    to: '/login',
  },
  {
    step: '04',
    title: 'Stay Well',
    subtitle: 'Track & sustain your balance',
    desc: 'Log daily moods, complete guided reflections, earn wellness milestones, and observe your personal wellbeing progress over time.',
    icon: Sparkles,
    badge: 'Long-Term Growth',
    highlights: ['Mood trend visualisations', 'Activity progress & badges', 'Proactive check-in reminders'],
    cta: 'Explore Self-Help Library',
    to: '/resources',
  },
];

const pathways = [
  {
    title: 'Immediate Support',
    desc: 'Feeling overwhelmed right now? Connect directly with available 24×7 live support or start a private chat.',
    icon: Clock,
    cta: 'Access Support',
    to: '/login',
  },
  {
    title: 'Planned Counselling',
    desc: 'Browse counsellor specialisations and book a scheduled face-to-face session at your campus wellbeing centre.',
    icon: Calendar,
    cta: 'Explore Services',
    to: '/services',
  },
  {
    title: 'Self-Guided Wellness',
    desc: 'Build daily resilience with curated articles, breathing guides, and personal mood tracking at your own pace.',
    icon: BookOpen,
    cta: 'Browse Resources',
    to: '/resources',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45 } },
};

export const HowItWorks: React.FC = () => {
  const [selectedStep, setSelectedStep] = useState(0);
  const current = journeySteps[selectedStep];

  return (
    <div className="bg-ivory">
      {/* Interactive Editorial Hero */}
      <SpotlightSection
        tone="lavender"
        showGridReveal
        className="overflow-hidden bg-gradient-to-b from-lavender-light via-ivory to-ivory pt-16 pb-14 px-6 border-b border-ice-silver/70"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial="hidden"
            animate="show"
            variants={fadeUp}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-lavender-muted text-aubergine text-xs font-ui font-semibold mb-5 shadow-sm">
              <ShieldCheck size={14} className="text-marigold-600" />
              Simple, Guided Student Journey
            </span>
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-aubergine leading-tight">
              How <span className="font-editorial italic font-semibold text-aubergine-600">WELLORA</span> Works
            </h1>
            <p className="mt-4 text-lg text-secondary-text max-w-2xl leading-relaxed">
              Getting support shouldn&apos;t feel complicated. From creating your private student account to building lasting daily habits, here is your four-step wellness journey.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link to="/register" className="btn-marigold btn-lg rounded-full group">
                Create Your Account
                <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link to="/services" className="btn-outline btn-lg rounded-full">
                Explore Services
              </Link>
            </div>
          </motion.div>

          <div className="lg:col-span-5">
            <AbstractVisual3D variant="ribbon" />
          </div>
        </div>
      </SpotlightSection>

      {/* Interactive 4-Step Journey */}
      <section className="section">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="text-xs font-ui font-bold uppercase tracking-widest text-mocha mb-2">
              Four Simple Steps
            </p>
            <h2 className="section-title">From First Sign-In to Lasting Wellbeing</h2>
            <p className="section-subtitle mx-auto">
              Select or hover any step below to explore how each stage respects your privacy and schedule.
            </p>
          </div>

          <div className="relative">
            {/* Connecting desktop horizontal line */}
            <div
              aria-hidden="true"
              className="hidden lg:block absolute top-14 left-12 right-12 h-0.5 bg-gradient-to-r from-aubergine/20 via-marigold/60 to-aubergine/20"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {journeySteps.map((item, idx) => {
                const isSelected = selectedStep === idx;
                return (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: idx * 0.08 }}
                    onMouseEnter={() => setSelectedStep(idx)}
                    onClick={() => setSelectedStep(idx)}
                  >
                    <TiltCard
                      wrapperClassName="h-full"
                      className={`card p-6 h-full flex flex-col justify-between cursor-pointer transition-colors duration-300 ${
                        isSelected
                          ? 'bg-lavender-light/70 border-aubergine/35 shadow-card-hover'
                          : 'bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-6">
                          <div className="relative z-10 w-14 h-14 rounded-2xl bg-gradient-to-br from-aubergine to-aubergine-700 text-marigold flex items-center justify-center shadow-card transition-transform duration-300 group-hover:scale-105">
                            <item.icon size={24} />
                          </div>
                          <span className="font-heading text-4xl font-bold text-lavender-muted select-none">
                            {item.step}
                          </span>
                        </div>

                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-marigold-100 text-marigold-800 text-[11px] font-ui font-semibold mb-3">
                          {item.badge}
                        </span>
                        <h3 className="text-xl font-heading font-bold text-aubergine mb-1">
                          {item.title}
                        </h3>
                        <p className="text-xs font-ui font-medium text-mocha mb-3">{item.subtitle}</p>
                        <p className="text-sm text-secondary-text leading-relaxed mb-5">{item.desc}</p>
                      </div>

                      <ul className="space-y-2 pt-4 border-t border-ice-silver/70">
                        {item.highlights.map(h => (
                          <li key={h} className="flex items-center gap-2 text-xs text-main-text">
                            <CheckCircle2 size={14} className="text-success flex-shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    </TiltCard>
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Interactive Selected Step Action Strip */}
          <motion.div
            key={current.step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="mt-8 card-lavender p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-lavender-muted"
          >
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-xl bg-aubergine text-marigold flex items-center justify-center flex-shrink-0 font-heading font-bold">
                {current.step}
              </div>
              <div>
                <p className="text-xs font-ui font-bold uppercase tracking-wider text-mocha">
                  Selected Step · {current.badge}
                </p>
                <h3 className="text-lg font-heading font-bold text-aubergine mt-0.5">
                  {current.title}: {current.subtitle}
                </h3>
              </div>
            </div>
            <Link to={current.to} className="btn-primary btn-sm rounded-full px-5 self-start sm:self-center flex-shrink-0">
              {current.cta} <ArrowRight size={14} />
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Support Pathways */}
      <section className="py-16 px-6 bg-white border-y border-ice-silver/80">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-ui font-bold uppercase tracking-widest text-mocha mb-2">
                Tailored Pathways
              </p>
              <h2 className="section-title mb-0">Start Wherever You Feel Comfortable</h2>
            </div>
            <Link to="/contact" className="text-sm font-ui font-semibold text-aubergine hover:underline inline-flex items-center gap-1.5">
              Questions? Contact support <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {pathways.map(p => (
              <TiltCard
                key={p.title}
                tone="lavender"
                wrapperClassName="h-full"
                className="card-lavender p-7 flex flex-col justify-between h-full"
              >
                <div>
                  <div className="w-11 h-11 rounded-xl bg-white text-aubergine flex items-center justify-center shadow-sm mb-5 transition-transform duration-300 group-hover:scale-110">
                    <p.icon size={20} />
                  </div>
                  <h3 className="text-xl font-heading font-bold text-aubergine mb-2">{p.title}</h3>
                  <p className="text-sm text-secondary-text leading-relaxed mb-6">{p.desc}</p>
                </div>
                <Link to={p.to} className="inline-flex items-center gap-1.5 text-sm font-ui font-semibold text-aubergine hover:text-mocha transition-colors">
                  {p.cta} <ArrowRight size={15} />
                </Link>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive CTA Banner */}
      <SpotlightSection tone="dark" showGridReveal className="py-20 px-6 bg-aubergine-radial text-white overflow-hidden">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-4">
            Ready to begin your <span className="font-editorial italic text-marigold">wellness</span> journey?
          </h2>
          <p className="text-lavender/85 mb-8 max-w-xl mx-auto">
            Create your free student account in moments and explore counselling, workshops, and daily wellbeing tools.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link to="/register" className="btn-marigold btn-lg rounded-full group">
              Get Started Free
              <ArrowRight size={17} className="transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link to="/login" className="btn border border-white/25 bg-white/5 text-white hover:bg-white/12 btn-lg rounded-full">
              Log In to Portal
            </Link>
          </div>
        </div>
      </SpotlightSection>
    </div>
  );
};
