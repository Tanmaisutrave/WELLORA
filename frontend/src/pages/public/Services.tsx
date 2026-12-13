import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Video, MessageSquare, Users, BookOpen, BarChart2,
  GraduationCap, Award, ArrowRight, CheckCircle2, Sparkles
} from 'lucide-react';
import { motion } from 'framer-motion';
import { TiltCard } from '../../components/common/TiltCard';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { SpotlightSection } from '../../components/common/MouseSpotlight';

type CareCategory = 'all' | 'counselling' | 'tracking' | 'learning';

const services = [
  {
    icon: Video,
    category: 'counselling' as CareCategory,
    title: '24×7 Live Counselling',
    subtitle: 'Immediate support, anytime',
    desc: 'Connect instantly with an available counsellor via private video or audio—day, night, or weekends.',
    features: ['Instant counsellor routing', 'Video or audio sessions', '24 hours, 7 days a week'],
    to: '/login',
    cta: 'Access Live Support',
    highlight: true,
  },
  {
    icon: MessageSquare,
    category: 'counselling' as CareCategory,
    title: 'Chat Counselling',
    subtitle: 'Support at your own pace',
    desc: 'Private, text-based counselling conversations when speaking aloud feels difficult or inconvenient.',
    features: ['Real-time & async chat', 'Private message history', 'Accredited counsellors'],
    to: '/login',
    cta: 'Start Chat Session',
    highlight: false,
  },
  {
    icon: Users,
    category: 'counselling' as CareCategory,
    title: 'Face-to-Face Counselling',
    subtitle: 'In-person, on campus',
    desc: 'Schedule one-on-one appointments at private campus wellbeing centres across university buildings.',
    features: ['Multiple campus locations', 'Real-time slot booking', 'Private consultation rooms'],
    to: '/login',
    cta: 'Book Appointment',
    highlight: false,
  },
  {
    icon: BarChart2,
    category: 'tracking' as CareCategory,
    title: 'Assessments & Mood Tracker',
    subtitle: 'Understand your patterns',
    desc: 'Track daily emotions, reflect on wellbeing factors, and complete evidence-based self-assessments.',
    features: ['Daily mood check-ins', 'Trend visualisations', 'Personal wellbeing score'],
    to: '/login',
    cta: 'Track Your Mood',
    highlight: false,
  },
  {
    icon: GraduationCap,
    category: 'learning' as CareCategory,
    title: 'Workshops & Programs',
    subtitle: 'Interactive group learning',
    desc: 'Join facilitated sessions on exam anxiety, sleep hygiene, mindfulness, and healthy campus relationships.',
    features: ['Expert-led workshops', 'In-person & online modes', 'Easy seat registration'],
    to: '/login',
    cta: 'View Workshops',
    highlight: false,
  },
  {
    icon: Award,
    category: 'learning' as CareCategory,
    title: 'Specialised Trainings',
    subtitle: 'Build lasting skills',
    desc: 'Enrol in structured multi-module programmes in mental health literacy, peer support, and resilience.',
    features: ['Structured modules', 'Progress tracking', 'Completion certificates'],
    to: '/login',
    cta: 'View Trainings',
    highlight: false,
  },
  {
    icon: BookOpen,
    category: 'tracking' as CareCategory,
    title: 'Self-Help Resources',
    subtitle: 'Guided everyday toolkit',
    desc: 'Explore curated articles, breathing routines, grounding worksheets, and guided mindfulness practices.',
    features: ['Guided breathing & focus', 'Curated campus guides', 'Available anytime'],
    to: '/resources',
    cta: 'Explore Resources',
    highlight: false,
  },
];

const filters: { id: CareCategory; label: string }[] = [
  { id: 'all', label: 'All Pathways' },
  { id: 'counselling', label: '1-on-1 Counselling' },
  { id: 'tracking', label: 'Self-Help & Mood' },
  { id: 'learning', label: 'Workshops & Trainings' },
];

export const Services: React.FC = () => {
  const [selectedCategory, setSelectedCategory] = useState<CareCategory>('all');

  const visibleServices = services.filter(
    s => selectedCategory === 'all' || s.category === selectedCategory
  );

  return (
    <div className="bg-ivory">
      {/* Interactive Editorial Header */}
      <SpotlightSection
        tone="lavender"
        showGridReveal
        className="overflow-hidden bg-gradient-to-b from-lavender-light via-ivory to-ivory pt-16 pb-14 px-6 border-b border-ice-silver/70"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-lavender-muted text-aubergine text-xs font-ui font-semibold mb-5 shadow-sm">
              <Sparkles size={13} className="text-marigold-600" />
              Comprehensive Campus Care
            </span>
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-aubergine leading-tight">
              Our <span className="font-editorial italic font-semibold text-aubergine-600">Wellness</span> Services
            </h1>
            <p className="mt-4 text-lg text-secondary-text max-w-2xl leading-relaxed">
              Comprehensive mental health support designed for your academic and personal journey—available online and on campus.
            </p>

            {/* Interactive Pathway Filter */}
            <div className="flex flex-wrap gap-2 mt-7">
              {filters.map(f => {
                const active = selectedCategory === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setSelectedCategory(f.id)}
                    className={`relative px-4 py-2 rounded-full text-xs font-ui font-semibold transition-all ${
                      active
                        ? 'bg-aubergine text-white shadow-card'
                        : 'bg-white text-secondary-text border border-ice-silver hover:border-aubergine/30 hover:text-aubergine'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </motion.div>

          <div className="lg:col-span-5">
            <AbstractVisual3D variant="prism" />
          </div>
        </div>
      </SpotlightSection>

      {/* Services Grid */}
      <section className="section">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleServices.map((service, idx) => (
              <motion.div
                key={service.title}
                layout
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
                className={service.highlight ? 'md:col-span-2 lg:col-span-3' : ''}
              >
                <TiltCard
                  tone={service.highlight ? 'dark' : 'light'}
                  wrapperClassName="h-full"
                  className={`card p-7 h-full flex flex-col justify-between ${
                    service.highlight
                      ? 'bg-aubergine-radial text-white border-aubergine-700'
                      : 'bg-white'
                  }`}
                >
                  <div className={service.highlight ? 'grid lg:grid-cols-12 gap-8 items-center' : ''}>
                    <div className={service.highlight ? 'lg:col-span-7' : ''}>
                      <div className="flex items-start gap-4 mb-4">
                        <div
                          className={`w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${
                            service.highlight
                              ? 'bg-marigold text-aubergine-950 shadow-marigold'
                              : 'bg-lavender text-aubergine'
                          }`}
                        >
                          <service.icon size={22} />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2
                              className={`text-xl font-heading font-bold ${
                                service.highlight ? 'text-white' : 'text-aubergine'
                              }`}
                            >
                              {service.title}
                            </h2>
                            {service.highlight && (
                              <span className="px-2.5 py-0.5 rounded-full bg-white/15 text-marigold text-[11px] font-ui font-semibold">
                                24×7 Featured
                              </span>
                            )}
                          </div>
                          <p
                            className={`text-xs font-ui font-medium mt-0.5 ${
                              service.highlight ? 'text-lavender/80' : 'text-mocha'
                            }`}
                          >
                            {service.subtitle}
                          </p>
                        </div>
                      </div>
                      <p
                        className={`text-sm leading-relaxed mb-5 ${
                          service.highlight ? 'text-lavender/85' : 'text-secondary-text'
                        }`}
                      >
                        {service.desc}
                      </p>
                    </div>

                    <div className={service.highlight ? 'lg:col-span-5' : ''}>
                      <ul className="space-y-2 mb-6">
                        {service.features.map(f => (
                          <li
                            key={f}
                            className={`flex items-center gap-2 text-xs font-ui ${
                              service.highlight ? 'text-white/90' : 'text-main-text'
                            }`}
                          >
                            <CheckCircle2
                              size={14}
                              className={service.highlight ? 'text-marigold flex-shrink-0' : 'text-success flex-shrink-0'}
                            />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                      <Link
                        to={service.to}
                        className={
                          service.highlight
                            ? 'btn-marigold w-full sm:w-auto rounded-full px-6 group'
                            : 'btn-outline w-full rounded-xl group'
                        }
                      >
                        {service.cta}
                        <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </TiltCard>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Disclaimer */}
      <section className="py-8 px-6 bg-lavender-light/70 border-t border-ice-silver">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs sm:text-sm text-secondary-text">
            <strong className="text-aubergine font-ui">Important Notice:</strong> WELLORA is a university wellness demonstration platform and does not constitute emergency clinical or medical care. For urgent emergencies, please contact local emergency services.
          </p>
        </div>
      </section>
    </div>
  );
};
