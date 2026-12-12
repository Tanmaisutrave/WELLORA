import React from 'react';
import { Link } from 'react-router-dom';
import { Heart, Target, Eye, Users, Shield, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const fadeUp = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { duration: 0.5 } } };
const stagger = { show: { transition: { staggerChildren: 0.1 } } };

const values = [
  { icon: Shield, title: 'Confidentiality First', desc: 'Every interaction on WELLORA is private. We hold ourselves to the highest professional and ethical standards.' },
  { icon: Heart, title: 'Compassionate Care', desc: 'We approach student wellbeing with empathy, without judgement, and with genuine respect for each individual journey.' },
  { icon: Users, title: 'Inclusive Access', desc: 'Wellbeing support should be available to every student, regardless of background, identity, or circumstance.' },
  { icon: Target, title: 'Evidence-Based Practice', desc: 'Our interventions and tools are grounded in clinical research and continuously reviewed for effectiveness.' },
];

const team = [
  { name: 'Dr. Sarah Mitchell', title: 'Senior Counselling Psychologist', quals: 'PhD Clinical Psychology, BPS Chartered', exp: '12 years' },
  { name: 'Dr. Emeka Okafor', title: 'Counselling Psychologist', quals: 'DClinPsy, BACP Accredited', exp: '8 years' },
  { name: 'Dr. Lisa Chen', title: 'Student Wellbeing Counsellor', quals: 'MA Counselling Psychology, CCPA', exp: '6 years' },
  { name: 'Mr. James Wilson', title: 'Wellbeing Support Counsellor', quals: 'MSc Counselling, MBACP', exp: '5 years' },
];

export const About: React.FC = () => (
  <div className="bg-ivory">
    {/* Hero */}
    <section className="bg-primary py-20 px-6">
      <div className="max-w-4xl mx-auto text-center">
        <div className="inline-flex items-center gap-2 bg-white/10 text-white/80 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
          <Heart size={12} className="fill-white" />
          About WELLORA
        </div>
        <h1 className="text-4xl md:text-5xl font-heading font-bold text-white mb-6">
          Supporting student wellbeing at every step
        </h1>
        <p className="text-lg text-white/70 max-w-2xl mx-auto leading-relaxed">
          WELLORA was built in response to the growing mental health challenges facing university students worldwide — combining clinical expertise with modern technology to deliver accessible, compassionate support.
        </p>
      </div>
    </section>

    {/* Mission & Vision */}
    <section className="py-20 px-6 bg-white">
      <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-12">
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
          <div className="w-12 h-12 bg-mint rounded-xl flex items-center justify-center mb-5">
            <Target size={22} className="text-primary" />
          </div>
          <h2 className="text-2xl font-heading font-bold text-main-text mb-4">Our Mission</h2>
          <p className="text-secondary-text leading-relaxed mb-4">
            To make high-quality, evidence-based mental health and wellbeing support accessible to every university student — removing barriers of stigma, cost, geography, and time.
          </p>
          <p className="text-secondary-text leading-relaxed">
            We believe that academic success and personal wellbeing are inseparable. When students thrive emotionally and mentally, they achieve more, contribute more, and live fuller lives.
          </p>
        </motion.div>
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp}>
          <div className="w-12 h-12 bg-mint rounded-xl flex items-center justify-center mb-5">
            <Eye size={22} className="text-primary" />
          </div>
          <h2 className="text-2xl font-heading font-bold text-main-text mb-4">Our Vision</h2>
          <p className="text-secondary-text leading-relaxed mb-4">
            A university community where every student has the tools, support, and confidence to manage their mental health — and where seeking help is a sign of strength, not weakness.
          </p>
          <p className="text-secondary-text leading-relaxed">
            We envision WELLORA as the standard for university wellbeing platforms globally — a trusted partner for institutions committed to holistic student development.
          </p>
        </motion.div>
      </div>
    </section>

    {/* Values */}
    <section className="py-20 px-6 bg-ivory">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="section-title">Our Values</h2>
          <p className="section-subtitle mx-auto text-center mt-3">
            The principles that guide every decision we make.
          </p>
        </div>
        <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={stagger}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {values.map(v => (
            <motion.div key={v.title} variants={fadeUp} className="card p-6">
              <div className="w-10 h-10 bg-mint rounded-lg flex items-center justify-center mb-4">
                <v.icon size={18} className="text-primary" />
              </div>
              <h4 className="font-heading font-semibold text-main-text mb-2">{v.title}</h4>
              <p className="text-sm text-secondary-text leading-relaxed">{v.desc}</p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>

    {/* Goals */}
    <section className="py-20 px-6 bg-white">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="section-title">Our Goals for Student Wellbeing</h2>
        </div>
        <div className="space-y-5">
          {[
            { num: '01', title: 'Reduce Barriers to Support', desc: 'Eliminate stigma and logistical barriers by making support available digitally, anonymously, and around the clock.' },
            { num: '02', title: 'Build Long-Term Resilience', desc: 'Equip students with skills and tools they carry throughout their lives — not just while they are at university.' },
            { num: '03', title: 'Enable Early Intervention', desc: 'Use mood tracking and engagement data to identify students who may benefit from proactive outreach before situations escalate.' },
            { num: '04', title: 'Support the Whole University Community', desc: 'Provide training and resources for counsellors, academic staff, and student leaders to create a campus-wide culture of wellbeing.' },
          ].map(goal => (
            <div key={goal.num} className="card p-6 flex gap-5">
              <div className="text-3xl font-heading font-bold text-primary/15 flex-shrink-0 w-10">{goal.num}</div>
              <div>
                <h4 className="font-heading font-semibold text-main-text mb-1">{goal.title}</h4>
                <p className="text-sm text-secondary-text leading-relaxed">{goal.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* Team */}
    <section className="py-20 px-6 bg-ivory">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="section-title">Our Counselling Team</h2>
          <p className="section-subtitle mx-auto text-center mt-3">
            Qualified, experienced, and dedicated to your wellbeing.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {team.map(member => (
            <div key={member.name} className="card p-5">
              <div className="w-14 h-14 bg-primary rounded-full flex items-center justify-center text-white text-xl font-bold mb-4">
                {member.name.split(' ').map(n => n[0]).join('').substring(0, 2)}
              </div>
              <h4 className="font-heading font-semibold text-main-text">{member.name}</h4>
              <p className="text-xs text-teal font-medium mt-0.5">{member.title}</p>
              <p className="text-xs text-secondary-text mt-2">{member.quals}</p>
              <p className="text-xs text-secondary-text mt-1">{member.exp} experience</p>
            </div>
          ))}
        </div>
      </div>
    </section>

    {/* CTA */}
    <section className="py-16 px-6 bg-primary">
      <div className="max-w-2xl mx-auto text-center">
        <h2 className="text-2xl font-heading font-bold text-white mb-4">Start your wellbeing journey today</h2>
        <p className="text-white/70 mb-7">Join the WELLORA community and get the support you deserve.</p>
        <Link to="/register" className="btn bg-white text-primary hover:bg-white/90 font-semibold">
          Get Started <ArrowRight size={16} />
        </Link>
      </div>
    </section>
  </div>
);
