import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Target, Gem, Shield, Heart, Users, ArrowRight, Star, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { TiltCard } from '../../components/common/TiltCard';
import { SpotlightSection } from '../../components/common/MouseSpotlight';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useApi } from '../../hooks/useApi';
import { counsellorService } from '../../services/counsellorService';
import type { Counsellor } from '../../types';

const triad = [
  {
    icon: Eye,
    title: 'Our Vision',
    desc: 'A healthier, more balanced student community where mental well-being sits naturally alongside academic growth.',
  },
  {
    icon: Target,
    title: 'Our Mission',
    desc: 'To provide accessible, confidential, and student-friendly wellness support without barriers of stigma or schedule.',
  },
  {
    icon: Gem,
    title: 'Our Values',
    desc: 'Empathy, Inclusivity, Privacy, and Student First—guiding every conversation, tool, and campus partnership.',
  },
];

const goals = [
  { num: '01', title: 'Reduce Barriers to Support', desc: 'Eliminate stigma and friction by offering confidential digital, chat, and on-campus pathways in one place.' },
  { num: '02', title: 'Build Long-Term Resilience', desc: 'Equip students with practical emotional regulation, mindfulness, and sleep skills that last beyond graduation.' },
  { num: '03', title: 'Enable Early Reflection', desc: 'Help students notice mood shifts and stress patterns early through gentle daily check-ins and self-assessments.' },
  { num: '04', title: 'Support the Campus Community', desc: 'Connect students, counsellors, and university coordinators around a shared culture of holistic wellbeing.' },
];

const pillars = [
  { icon: Shield, title: 'Confidentiality First', desc: 'Strict privacy protections across every session, log, and message.' },
  { icon: Heart, title: 'Compassionate Care', desc: 'Warm, judgement-free support grounded in evidence-based practice.' },
  { icon: Users, title: 'Inclusive Access', desc: 'Built for students across all departments, years, and backgrounds.' },
];

export const About: React.FC = () => {
  const { data: counsellors = [], isLoading } = useApi<Counsellor[]>(
    () => counsellorService.listAll(),
    []
  );

  return (
    <div className="bg-ivory">
      {/* Interactive Editorial Top Split */}
      <SpotlightSection
        tone="lavender"
        showGridReveal
        className="overflow-hidden bg-gradient-to-b from-lavender-light via-ivory to-ivory pt-16 pb-16 px-6 border-b border-ice-silver/70"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-lavender-muted text-aubergine text-xs font-ui font-semibold mb-5 shadow-sm">
              <Sparkles size={13} className="text-marigold-600" />
              About Our Platform
            </span>
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-aubergine leading-tight">
              About <span className="font-editorial italic font-semibold text-aubergine-600">WELLORA</span>
            </h1>
            <p className="mt-5 text-lg text-secondary-text leading-relaxed">
              WELLORA is a student-focused mental health and wellness platform designed to support your academic, emotional, and personal growth throughout university life.
            </p>
            <p className="mt-4 text-sm text-secondary-text leading-relaxed">
              By uniting accredited counselling, self-help toolkits, mood reflection, and interactive campus workshops inside one calm interface, we make reaching out feel approachable and safe.
            </p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link to="/services" className="btn-primary rounded-full group">
                Explore Services
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link to="/how-it-works" className="btn-outline rounded-full">
                How It Works
              </Link>
            </div>
          </motion.div>

          <div className="lg:col-span-6">
            <AbstractVisual3D variant="orbital" />
          </div>
        </div>
      </SpotlightSection>

      {/* Vision / Mission / Values Triad */}
      <section className="section">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {triad.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
              >
                <TiltCard
                  tone="lavender"
                  wrapperClassName="h-full"
                  className="card-lavender p-8 text-center h-full flex flex-col items-center"
                >
                  <div className="w-16 h-16 rounded-2xl bg-white text-aubergine flex items-center justify-center shadow-card mb-5 border border-ice-silver/60 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
                    <item.icon size={26} className="text-aubergine" />
                  </div>
                  <h2 className="text-2xl font-heading font-bold text-aubergine mb-3">{item.title}</h2>
                  <p className="text-sm text-secondary-text leading-relaxed">{item.desc}</p>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Principles */}
      <section className="py-16 px-6 bg-white border-y border-ice-silver/80">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          {pillars.map((p, idx) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
            >
              <TiltCard maxTilt={5} className="flex items-start gap-4 p-6 rounded-2xl bg-ivory border border-ice-silver/80 h-full">
                <div className="w-11 h-11 rounded-xl bg-marigold-100 text-marigold-800 flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-105">
                  <p.icon size={20} />
                </div>
                <div>
                  <h3 className="text-base font-ui font-bold text-aubergine mb-1">{p.title}</h3>
                  <p className="text-sm text-secondary-text leading-relaxed">{p.desc}</p>
                </div>
              </TiltCard>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Goals */}
      <section className="section">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <p className="text-xs font-ui font-bold uppercase tracking-widest text-mocha mb-2">
              Our Purpose
            </p>
            <h2 className="section-title">Goals for Student Wellbeing</h2>
          </div>
          <div className="space-y-4">
            {goals.map((goal, idx) => (
              <motion.div
                key={goal.num}
                initial={{ opacity: 0, x: -12 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
              >
                <TiltCard maxTilt={3} className="card p-6 sm:p-7 flex items-start gap-5 bg-white">
                  <div className="text-3xl font-heading font-bold text-marigold-600 flex-shrink-0 w-10">
                    {goal.num}
                  </div>
                  <div>
                    <h3 className="text-lg font-heading font-bold text-aubergine mb-1">{goal.title}</h3>
                    <p className="text-sm text-secondary-text leading-relaxed">{goal.desc}</p>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Counselling Team (Live from Backend Directory) */}
      <section className="py-16 px-6 bg-white border-t border-ice-silver/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-ui font-bold uppercase tracking-widest text-mocha mb-2">
              Accredited Specialists
            </p>
            <h2 className="section-title">Our Counselling Team</h2>
            <p className="section-subtitle mx-auto">
              Qualified campus professionals dedicated to supporting student mental health.
            </p>
          </div>

          {isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : counsellors.length === 0 ? (
            <div className="card-lavender p-8 text-center max-w-xl mx-auto">
              <p className="text-sm font-ui font-semibold text-aubergine">
                Counsellor directory loads directly from the campus backend.
              </p>
              <p className="text-xs text-secondary-text mt-1">
                Sign in or start the backend API server to view currently active campus counsellors.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {counsellors.map((member, idx) => {
                const initials = member.name
                  .split(' ')
                  .map(n => n[0])
                  .join('')
                  .substring(0, 2)
                  .toUpperCase();
                return (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                  >
                    <TiltCard wrapperClassName="h-full" className="card p-6 bg-white h-full flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-aubergine to-aubergine-700 text-marigold flex items-center justify-center font-ui font-bold text-base shadow-sm transition-transform duration-300 group-hover:scale-105">
                            {initials}
                          </div>
                          {member.rating > 0 && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-marigold-100 text-marigold-800 text-xs font-ui font-bold">
                              <Star size={11} className="fill-marigold text-marigold" />
                              {member.rating.toFixed(1)}
                            </span>
                          )}
                        </div>
                        <h3 className="text-lg font-heading font-bold text-aubergine">{member.name}</h3>
                        <p className="text-xs font-ui font-semibold text-mocha mt-0.5">{member.title}</p>
                        {member.qualifications.length > 0 && (
                          <p className="text-xs text-secondary-text mt-2.5 leading-relaxed">
                            {member.qualifications.join(' · ')}
                          </p>
                        )}
                      </div>
                      <div className="mt-4 pt-3 border-t border-ice-silver/70 flex items-center justify-between text-xs font-ui text-secondary-text">
                        <span>{member.experience} yrs exp</span>
                        <span className="capitalize text-aubergine font-semibold">{member.availabilityStatus}</span>
                      </div>
                    </TiltCard>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Spotlight CTA */}
      <SpotlightSection tone="dark" showGridReveal className="py-16 px-6 bg-aubergine-radial text-white overflow-hidden">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-3xl font-heading font-bold text-white mb-3">
            Start your <span className="font-editorial italic text-marigold">wellbeing</span> journey today
          </h2>
          <p className="text-lavender/85 mb-7">
            Join WELLORA and access private, student-first wellness care on your terms.
          </p>
          <Link to="/register" className="btn-marigold btn-lg rounded-full group">
            Get Started
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </SpotlightSection>
    </div>
  );
};
