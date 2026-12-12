import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, Video, MessageSquare, Users, BookOpen, BarChart2,
  GraduationCap, Award, CheckCircle, ChevronDown, ChevronUp,
  Shield, Clock, Heart, Star, Phone
} from 'lucide-react';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const stagger = {
  show: { transition: { staggerChildren: 0.1 } },
};

const services = [
  { icon: Video, label: '24×7 Live Counselling', desc: 'Connect with a counsellor instantly, any time of day or night.' },
  { icon: MessageSquare, label: 'Chat Counselling', desc: 'Text-based sessions at your own pace, in a private space.' },
  { icon: Users, label: 'Face-to-Face', desc: 'In-person sessions at campus wellbeing centres.' },
  { icon: BookOpen, label: 'Self-Help Tools', desc: 'Meditations, breathing exercises, and guided activities.' },
  { icon: BarChart2, label: 'Mood Tracking', desc: 'Daily check-ins and wellbeing assessments with trend insights.' },
  { icon: GraduationCap, label: 'Workshops', desc: 'Group sessions on stress, anxiety, relationships and more.' },
  { icon: Award, label: 'Specialised Trainings', desc: 'Certified programmes in mental health first aid and peer support.' },
];

const steps = [
  { step: '01', title: 'Create Your Account', desc: 'Register with your university email and set up your secure student profile in minutes.' },
  { step: '02', title: 'Choose Your Support', desc: 'Browse counselling options, workshops, and self-help resources tailored to your needs.' },
  { step: '03', title: 'Connect & Engage', desc: 'Book appointments, join sessions, and track your wellbeing journey in one place.' },
  { step: '04', title: 'Track Your Progress', desc: 'Monitor your activity, mood trends, and achievements as you grow.' },
];

const benefits = [
  'Completely confidential and private',
  'Available 24 hours, 7 days a week',
  'Qualified, university-accredited counsellors',
  'No waitlists for chat and live support',
  'Personalised wellbeing tracking',
  'Workshops and certified training programmes',
  'Integrated with university student services',
  'Mobile-friendly, accessible anywhere',
];

const testimonials = [
  {
    name: 'Aisha P.',
    course: '3rd Year, Computer Science',
    quote: 'WELLORA helped me navigate one of the hardest semesters of my degree. The chat counselling was available exactly when I needed it most.',
    rating: 5,
  },
  {
    name: 'James C.',
    course: '2nd Year, Psychology',
    quote: 'The mood tracker gave me real insight into my patterns. I could see clear connections between my sleep, stress levels and academic performance.',
    rating: 5,
  },
  {
    name: 'Sofia M.',
    course: '4th Year, Business',
    quote: 'The anxiety workshop was genuinely transformative. I now have practical tools I use every single day, even outside university.',
    rating: 5,
  },
];

const faqs = [
  { q: 'Is WELLORA confidential?', a: 'Yes. All counselling sessions and personal data are kept strictly confidential in accordance with professional ethical standards and university data protection policies. Information is only shared in exceptional circumstances where there is serious risk of harm.' },
  { q: 'How quickly can I access support?', a: 'The 24×7 Live Counselling service offers immediate connection to available counsellors. Chat-based sessions can typically be arranged within hours. Face-to-face appointments are usually available within 2–3 working days.' },
  { q: 'Is WELLORA available to all students?', a: 'WELLORA is available to all currently enrolled students at participating universities. You will need a valid university email address to register.' },
  { q: 'Are the counsellors qualified?', a: 'All WELLORA counsellors are professionally qualified, hold relevant postgraduate degrees, and are accredited by recognised bodies such as BACP, BPS, or equivalent national organisations.' },
  { q: 'What if I am in a crisis right now?', a: 'If you are in immediate danger, please call your local emergency services (999/911). The WELLORA crisis line (+1 555-911-HELP) connects you to trained crisis support 24×7. This is a demonstration platform — please use real emergency services for genuine crises.' },
  { q: 'Can I use WELLORA on my phone?', a: 'Yes. WELLORA is fully responsive and works on smartphones, tablets, and computers without needing to download an app.' },
];

export const Home: React.FC = () => {
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  return (
    <div className="bg-ivory">
      {/* Hero */}
      <section className="relative bg-primary overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-20 left-10 w-72 h-72 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-7xl mx-auto px-6 py-24 md:py-36">
          <motion.div
            initial="hidden"
            animate="show"
            variants={stagger}
            className="max-w-3xl"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 bg-white/10 text-white/90 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
              <Heart size={12} className="fill-white" />
              <span>Integrated University Wellbeing Platform</span>
            </motion.div>
            <motion.h1 variants={fadeUp} className="text-4xl md:text-6xl font-heading font-bold text-white leading-tight">
              Your Wellbeing.<br />Your Journey.
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-6 text-lg text-white/75 max-w-xl leading-relaxed">
              WELLORA brings together counselling, self-help tools, workshops, and wellbeing tracking in one seamless platform — built for university students, by mental health professionals.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-col sm:flex-row gap-4 mt-10">
              <Link to="/register" className="btn bg-white text-primary hover:bg-white/90 btn-lg font-semibold shadow-lg">
                Get Started Free
                <ArrowRight size={18} />
              </Link>
              <Link to="/services" className="btn border border-white/30 text-white hover:bg-white/10 btn-lg">
                Explore Services
              </Link>
            </motion.div>
            <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-6 mt-12">
              {[
                { icon: Clock, text: '24×7 Available' },
                { icon: Shield, text: 'Fully Confidential' },
                { icon: Users, text: '1,200+ Students Supported' },
              ].map(item => (
                <div key={item.text} className="flex items-center gap-2 text-white/70">
                  <item.icon size={15} className="text-white/50" />
                  <span className="text-sm">{item.text}</span>
                </div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Services Overview */}
      <section className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
            <motion.div variants={fadeUp} className="text-center mb-12">
              <h2 className="section-title">Everything you need for your wellbeing</h2>
              <p className="section-subtitle mx-auto text-center mt-3">
                A complete range of mental health and wellbeing services, available whenever you need them.
              </p>
            </motion.div>
            <motion.div variants={stagger} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {services.map((s) => (
                <motion.div key={s.label} variants={fadeUp} className="card-hover p-5 group">
                  <div className="w-10 h-10 bg-mint rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/10 transition-colors">
                    <s.icon size={20} className="text-primary" />
                  </div>
                  <h4 className="font-heading font-semibold text-main-text mb-1.5">{s.label}</h4>
                  <p className="text-sm text-secondary-text leading-relaxed">{s.desc}</p>
                </motion.div>
              ))}
            </motion.div>
            <motion.div variants={fadeUp} className="text-center mt-10">
              <Link to="/services" className="btn-secondary">
                View All Services
                <ArrowRight size={16} />
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* 24x7 Section */}
      <section className="bg-primary py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <span className="inline-flex items-center gap-2 bg-white/10 text-white/80 text-xs font-semibold px-3 py-1.5 rounded-full mb-5">
                <div className="w-2 h-2 bg-success rounded-full animate-pulse" />
                Always Available
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-white mb-5">
                24×7 counselling, when you need it most
              </h2>
              <p className="text-white/70 leading-relaxed mb-8">
                Mental health challenges don't follow office hours. WELLORA's live counselling service connects you to a qualified counsellor any time — evenings, weekends, and holidays included.
              </p>
              <ul className="space-y-3 mb-8">
                {[
                  'Instant connection to available counsellors',
                  'Video and audio session options',
                  'Qualified, university-accredited professionals',
                  'Fully private and confidential',
                ].map(item => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-white/80">
                    <CheckCircle size={16} className="text-success flex-shrink-0 mt-0.5" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link to="/login" className="btn bg-white text-primary hover:bg-white/90 font-semibold">
                Access Live Support
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Counsellors Online', value: '4', icon: Users },
                { label: 'Avg. Wait Time', value: '< 2 min', icon: Clock },
                { label: 'Sessions This Month', value: '162', icon: Video },
                { label: 'Student Satisfaction', value: '96%', icon: Star },
              ].map(stat => (
                <div key={stat.label} className="bg-white/10 rounded-xl p-5 border border-white/10">
                  <stat.icon size={20} className="text-white/50 mb-3" />
                  <p className="text-2xl font-heading font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-white/60 mt-1">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}>
            <motion.div variants={fadeUp} className="text-center mb-14">
              <h2 className="section-title">How WELLORA works</h2>
              <p className="section-subtitle mx-auto text-center mt-3">
                Getting support is straightforward. Here's how to get started.
              </p>
            </motion.div>
            <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {steps.map((s, i) => (
                <motion.div key={s.step} variants={fadeUp} className="relative">
                  <div className="text-5xl font-heading font-bold text-primary/8 mb-4">{s.step}</div>
                  {i < steps.length - 1 && (
                    <div className="hidden lg:block absolute top-6 left-full w-full h-px bg-border -translate-x-1/2" />
                  )}
                  <h4 className="font-heading font-semibold text-main-text mb-2">{s.title}</h4>
                  <p className="text-sm text-secondary-text leading-relaxed">{s.desc}</p>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Benefits */}
      <section className="py-20 px-6 bg-mint/30">
        <div className="max-w-7xl mx-auto">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="section-title">Built for student life</h2>
              <p className="section-subtitle mt-3 mb-8">
                WELLORA understands the unique pressures of university — academic stress, social challenges, financial worries, and life transitions.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {benefits.map(b => (
                  <div key={b} className="flex items-start gap-2.5">
                    <CheckCircle size={16} className="text-success flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-secondary-text">{b}</span>
                  </div>
                ))}
              </div>
              <Link to="/register" className="btn-primary mt-8">
                Start Your Journey
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className="card p-6">
              <h4 className="font-heading font-semibold text-main-text mb-5">Platform at a Glance</h4>
              <div className="space-y-4">
                {[
                  { label: 'Registered Students', value: '1,248', bar: 85 },
                  { label: 'Counselling Sessions', value: '810', bar: 68 },
                  { label: 'Workshop Participants', value: '316', bar: 52 },
                  { label: 'Avg. Wellbeing Score', value: '68/100', bar: 68 },
                ].map(item => (
                  <div key={item.label}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="text-secondary-text">{item.label}</span>
                      <span className="font-semibold text-main-text">{item.value}</span>
                    </div>
                    <div className="h-2 bg-border rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all duration-700"
                        style={{ width: `${item.bar}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-secondary-text mt-4">
                * Demo data for illustration purposes only
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="section-title">What students say</h2>
            <p className="section-subtitle mx-auto text-center mt-3">
              The following testimonials are illustrative demo content and do not represent real student feedback.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t) => (
              <div key={t.name} className="card p-6">
                <div className="flex gap-0.5 mb-4">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} size={14} className="text-warning fill-warning" />
                  ))}
                </div>
                <p className="text-sm text-secondary-text leading-relaxed mb-5 italic">"{t.quote}"</p>
                <div className="flex items-center gap-3 pt-4 border-t border-border">
                  <div className="w-9 h-9 bg-primary rounded-full flex items-center justify-center text-white text-xs font-bold">
                    {t.name.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-main-text">{t.name}</p>
                    <p className="text-xs text-secondary-text">{t.course}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="text-center text-xs text-secondary-text mt-6">
            Demo testimonials — not real student data
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-20 px-6 bg-ivory">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="section-title">Frequently Asked Questions</h2>
          </div>
          <div className="space-y-3">
            {faqs.map((faq, i) => (
              <div key={i} className="card overflow-hidden">
                <button
                  onClick={() => setOpenFaq(openFaq === i ? null : i)}
                  className="w-full flex items-center justify-between px-5 py-4 text-left hover:bg-ivory transition-colors"
                >
                  <span className="text-sm font-semibold text-main-text pr-4">{faq.q}</span>
                  {openFaq === i ? (
                    <ChevronUp size={16} className="text-secondary-text flex-shrink-0" />
                  ) : (
                    <ChevronDown size={16} className="text-secondary-text flex-shrink-0" />
                  )}
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 border-t border-border">
                    <p className="text-sm text-secondary-text leading-relaxed mt-4">{faq.a}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-20 px-6 bg-primary">
        <div className="max-w-3xl mx-auto text-center">
          <Phone size={32} className="text-white/40 mx-auto mb-5" />
          <h2 className="text-3xl font-heading font-bold text-white mb-4">
            Ready to take the first step?
          </h2>
          <p className="text-white/70 mb-8">
            Join over 1,200 students who have already started their wellbeing journey with WELLORA.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link to="/register" className="btn bg-white text-primary hover:bg-white/90 btn-lg font-semibold shadow-lg">
              Create Your Account
            </Link>
            <Link to="/contact" className="btn border border-white/30 text-white hover:bg-white/10 btn-lg">
              Contact Support
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};
