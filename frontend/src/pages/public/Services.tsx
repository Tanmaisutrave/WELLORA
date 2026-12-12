import React from 'react';
import { Link } from 'react-router-dom';
import { Video, MessageSquare, Users, BookOpen, BarChart2, GraduationCap, Award, ArrowRight, CheckCircle } from 'lucide-react';
import { motion } from 'framer-motion';

const fadeUp = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } };

const services = [
  {
    icon: Video,
    title: '24×7 Live Counselling',
    subtitle: 'Always available, never alone',
    desc: 'Connect instantly with a qualified counsellor via video or audio call, any time of day or night — including weekends and holidays. No appointment needed.',
    features: ['Instant connection', 'Video or audio options', 'Available 24 hours, 7 days', 'Qualified counsellors only'],
    to: '/login',
    cta: 'Access Live Support',
    highlight: true,
  },
  {
    icon: MessageSquare,
    title: 'Chat-Based Counselling',
    subtitle: 'Support at your own pace',
    desc: 'Engage in text-based counselling sessions with a dedicated counsellor. Ideal if you prefer writing over speaking, or need flexible scheduling.',
    features: ['Async text messaging', 'Private conversation history', 'Counsellor-led sessions', 'Schedule-flexible'],
    to: '/login',
    cta: 'Start Chat Session',
    highlight: false,
  },
  {
    icon: Users,
    title: 'Face-to-Face Counselling',
    subtitle: 'In-person, on campus',
    desc: 'Book appointments at campus wellbeing centres for in-person counselling sessions. Available at multiple locations across the university.',
    features: ['Multiple campus locations', 'Individual appointments', 'Regular ongoing sessions', 'Private consultation rooms'],
    to: '/login',
    cta: 'Book Appointment',
    highlight: false,
  },
  {
    icon: BookOpen,
    title: 'Self-Help Tools',
    subtitle: 'Build your own toolkit',
    desc: 'Access a comprehensive library of guided meditations, breathing exercises, journaling prompts, and wellbeing resources — available any time.',
    features: ['Guided meditations', 'Breathing exercises', 'Stress management guides', 'Wellbeing articles & worksheets'],
    to: '/login',
    cta: 'Explore Self-Help',
    highlight: false,
  },
  {
    icon: BarChart2,
    title: 'Assessments & Mood Tracking',
    subtitle: 'Understand your patterns',
    desc: 'Complete wellbeing assessments, track your daily mood, and gain insights into your emotional patterns over time. Demo tools — not clinical instruments.',
    features: ['Daily mood logging', 'Trend visualisation', 'GAD-7 & wellbeing assessments', 'Personal progress tracking'],
    to: '/login',
    cta: 'Track Your Mood',
    highlight: false,
  },
  {
    icon: GraduationCap,
    title: 'Workshops & Programs',
    subtitle: 'Learn with others',
    desc: 'Join facilitated group workshops covering anxiety, mindfulness, resilience, sleep, and more. Available in-person, online, and hybrid formats.',
    features: ['Expert-facilitated sessions', 'In-person & online options', 'Wide range of topics', 'Group learning environment'],
    to: '/login',
    cta: 'View Workshops',
    highlight: false,
  },
  {
    icon: Award,
    title: 'Specialised Trainings',
    subtitle: 'Build lasting skills',
    desc: 'Enrol in structured multi-week training programmes — including Mental Health First Aid, Peer Support, MBSR, and Wellness Coaching — earning recognised certificates.',
    features: ['Accredited certificates', 'Self-paced modules', 'Expert instructors', 'Progress tracking & completion'],
    to: '/login',
    cta: 'View Trainings',
    highlight: false,
  },
];

export const Services: React.FC = () => (
  <div className="bg-ivory">
    {/* Hero */}
    <section className="bg-primary py-20 px-6">
      <div className="max-w-4xl mx-auto text-center">
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-white mb-5">Our Services</h1>
        <p className="text-lg text-white/70 max-w-2xl mx-auto">
          A complete range of mental health and wellbeing support — from immediate crisis counselling to long-term skills training.
        </p>
      </div>
    </section>

    {/* Services Grid */}
    <section className="py-20 px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {services.map((service) => (
          <motion.div
            key={service.title}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true }}
            variants={fadeUp}
            className={`card overflow-hidden ${service.highlight ? 'border-primary/30 ring-1 ring-primary/10' : ''}`}
          >
            <div className="p-6 md:p-8">
              <div className="flex flex-col lg:flex-row gap-8">
                <div className="flex-1">
                  <div className="flex items-start gap-4 mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${
                      service.highlight ? 'bg-primary text-white' : 'bg-mint text-primary'
                    }`}>
                      <service.icon size={22} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-xl font-heading font-bold text-main-text">{service.title}</h3>
                        {service.highlight && (
                          <span className="badge bg-primary/10 text-primary text-xs">Featured</span>
                        )}
                      </div>
                      <p className="text-sm text-teal font-medium">{service.subtitle}</p>
                    </div>
                  </div>
                  <p className="text-secondary-text leading-relaxed">{service.desc}</p>
                </div>
                <div className="lg:w-72 flex-shrink-0">
                  <h5 className="text-xs font-semibold uppercase tracking-wider text-secondary-text mb-3">What's included</h5>
                  <ul className="space-y-2 mb-5">
                    {service.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-sm text-secondary-text">
                        <CheckCircle size={14} className="text-success flex-shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={service.to}
                    className={service.highlight ? 'btn-primary w-full text-center' : 'btn-outline w-full text-center'}
                  >
                    {service.cta}
                    <ArrowRight size={15} />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>

    {/* Disclaimer */}
    <section className="py-8 px-6 bg-warning/5 border-t border-warning/20">
      <div className="max-w-4xl mx-auto text-center">
        <p className="text-sm text-secondary-text">
          <strong className="text-main-text">Important:</strong> WELLORA is a demonstration platform. The services shown here do not constitute real medical, clinical, or emergency services. For genuine mental health emergencies, please contact your local emergency services.
        </p>
      </div>
    </section>
  </div>
);
