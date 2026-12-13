import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Users, UserCheck, ClipboardCheck, GraduationCap,
  MapPin, BookOpen, ArrowRight, ShieldCheck, Info, Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip
} from 'recharts';
import { TiltCard } from '../../components/common/TiltCard';
import { ChartCard } from '../../components/common/ChartCard';
import { AbstractVisual3D } from '../../components/common/AbstractVisual3D';
import { SpotlightSection } from '../../components/common/MouseSpotlight';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { useApi } from '../../hooks/useApi';
import { useAuthStore } from '../../store/authStore';
import { counsellorService } from '../../services/counsellorService';
import { resourceService } from '../../services/resourceService';
import { analyticsService } from '../../services/analyticsService';
import type { Counsellor, CampusLocation } from '../../types';

const impactPillars = [
  {
    title: 'Stigma-Free Access',
    desc: 'Students can initiate support privately via 24×7 chat, self-help guides, or scheduled on-campus sessions.',
  },
  {
    title: 'Early Wellbeing Insights',
    desc: 'Daily mood logs and validated assessments help students recognise patterns before academic stress compounds.',
  },
  {
    title: 'Campus-Wide Care Network',
    desc: 'Connecting qualified counsellors, structured workshops, and peer-support training across university departments.',
  },
];

export const OurImpact: React.FC = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const { data: counsellors = [], isLoading: loadingCounsellors } = useApi<Counsellor[]>(
    () => counsellorService.listAll(),
    []
  );
  const { data: locations = [], isLoading: loadingLocations } = useApi<CampusLocation[]>(
    () => counsellorService.getLocations(),
    []
  );
  const { data: resourcesData, isLoading: loadingResources } = useApi(
    () => resourceService.list({ page_size: 100 }),
    []
  );
  const { data: adminStats, isLoading: loadingAdminStats } = useApi(
    () => analyticsService.getDashboardStats(),
    [isAdmin],
    { enabled: isAdmin }
  );

  const isLoading = loadingCounsellors || loadingLocations || loadingResources || (isAdmin && loadingAdminStats);

  const availableCounsellorsCount = counsellors.length;
  const currentlyOnlineCount = counsellors.filter(c => c.availabilityStatus === 'available').length;
  const totalCounsellorSessions = counsellors.reduce((sum, c) => sum + (c.totalSessions || 0), 0);
  const totalResources = resourcesData?.total ?? resourcesData?.items?.length ?? 0;

  const counsellorChartData = counsellors.slice(0, 6).map(c => ({
    name: c.name.split(' ').slice(-1)[0],
    sessions: c.totalSessions || 0,
    experience: c.experience || 0,
  }));

  const impactCards = [
    {
      label: 'Students Supported',
      value: isAdmin && adminStats ? adminStats.total_students.toLocaleString() : 'Protected',
      detail: isAdmin && adminStats
        ? `${adminStats.active_students} active accounts · Live platform count`
        : 'Admin-only aggregate · Sign in as Administrator to view student count',
      isLive: Boolean(isAdmin && adminStats),
      icon: Users,
      tone: 'bg-lavender text-aubergine',
    },
    {
      label: 'Counsellors Available',
      value: isLoading ? '—' : availableCounsellorsCount.toLocaleString(),
      detail: `${currentlyOnlineCount} currently available · Live from backend`,
      isLive: true,
      icon: UserCheck,
      tone: 'bg-marigold-100 text-marigold-800',
    },
    {
      label: 'Assessments Completed',
      value: isAdmin && adminStats ? adminStats.assessment_submissions_count.toLocaleString() : 'Confidential',
      detail: isAdmin && adminStats
        ? `${adminStats.mood_entries_count} mood logs recorded · Live count`
        : 'Protected metric · Private student data restricted to Admin portal',
      isLive: Boolean(isAdmin && adminStats),
      icon: ClipboardCheck,
      tone: 'bg-mocha-soft text-mocha',
    },
    {
      label: 'Workshops Conducted',
      value: isAdmin && adminStats ? adminStats.total_workshops.toLocaleString() : 'Portal-Only',
      detail: isAdmin && adminStats
        ? `${adminStats.workshop_participants} participants · ${adminStats.workshop_participation_rate}% attendance`
        : `${totalCounsellorSessions.toLocaleString()} cumulative sessions logged by listed counsellors`,
      isLive: Boolean(isAdmin && adminStats),
      icon: GraduationCap,
      tone: 'bg-lavender-light text-aubergine border border-lavender',
    },
  ];

  return (
    <div className="bg-ivory">
      {/* Interactive Hero */}
      <SpotlightSection
        tone="lavender"
        showGridReveal
        className="overflow-hidden bg-gradient-to-br from-lavender-light via-ivory to-platinum-light pt-16 pb-14 px-6 border-b border-ice-silver/80"
      >
        <div className="max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-ice-silver text-aubergine text-xs font-ui font-semibold mb-5 shadow-sm">
              <Sparkles size={14} className="text-marigold-600" />
              Campus Wellbeing Transparency
            </span>
            <h1 className="text-4xl md:text-5xl font-heading font-bold text-aubergine leading-tight">
              Our <span className="font-editorial italic font-semibold text-aubergine-600">Impact</span> Across Campus
            </h1>
            <p className="mt-4 text-lg text-secondary-text max-w-2xl leading-relaxed">
              Making university communities healthier, happier, and more supportive—backed by transparent platform data and verified care services.
            </p>
            <div className="mt-6 inline-flex items-start gap-2.5 px-4 py-3 rounded-2xl bg-white/90 border border-ice-silver text-xs text-secondary-text max-w-xl shadow-sm">
              <Info size={16} className="text-aubergine flex-shrink-0 mt-0.5" />
              <span>
                WELLORA displays only verified backend records. Publicly accessible counts (counsellors, campus locations, and published resources) load live; student-identifiable aggregates remain protected behind administrator authentication.
              </span>
            </div>
          </motion.div>

          <div className="lg:col-span-5">
            <AbstractVisual3D variant="orbital" />
          </div>
        </div>
      </SpotlightSection>

      {/* Primary 4 Impact Metrics */}
      <section className="section">
        <div className="max-w-7xl mx-auto">
          {isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
              {impactCards.map((card, i) => (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.06 }}
                >
                  <TiltCard
                    wrapperClassName="h-full"
                    className="card p-6 h-full flex flex-col justify-between bg-white"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className={`w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 ${card.tone}`}>
                          <card.icon size={20} />
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-ui font-semibold ${
                            card.isLive
                              ? 'bg-success/10 text-success'
                              : 'bg-lavender-light text-secondary-text'
                          }`}
                        >
                          {card.isLive ? 'Live Data' : 'Protected Scope'}
                        </span>
                      </div>
                      <p className="text-xs font-ui font-semibold uppercase tracking-wider text-secondary-text">
                        {card.label}
                      </p>
                      <p className="text-3xl font-heading font-bold text-aubergine mt-1.5">
                        {card.value}
                      </p>
                    </div>
                    <p className="text-xs text-secondary-text mt-4 pt-3 border-t border-ice-silver/70 leading-relaxed">
                      {card.detail}
                    </p>
                  </TiltCard>
                </motion.div>
              ))}
            </div>
          )}

          {/* Publicly Verifiable Platform Footprint */}
          <div className="grid lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-7">
              <ChartCard
                title="Counsellor Session Reach (Live Public Directory)"
                subtitle="Cumulative completed sessions reported across active campus counsellors"
                className="h-full"
              >
                {counsellorChartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={counsellorChartData} margin={{ top: 10, right: 12, left: -10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDE3E8" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#6A5B68' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        cursor={{ fill: '#F5F2FA' }}
                        formatter={(value: number) => [value, 'Sessions']}
                      />
                      <Bar dataKey="sessions" fill="#3A0F34" radius={[8, 8, 0, 0]} maxBarSize={44} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-[260px] flex items-center justify-center text-sm text-secondary-text">
                    Connect to the backend API to display live counsellor session distribution.
                  </div>
                )}
              </ChartCard>
            </div>

            <div className="lg:col-span-5 grid gap-5">
              <TiltCard maxTilt={4} className="card p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-lavender flex items-center justify-center text-aubergine flex-shrink-0">
                  <MapPin size={22} />
                </div>
                <div>
                  <p className="text-xs font-ui font-semibold uppercase tracking-wider text-secondary-text">
                    Campus Wellbeing Centres
                  </p>
                  <p className="text-2xl font-heading font-bold text-aubergine mt-0.5">
                    {locations.length} Active Locations
                  </p>
                  <p className="text-xs text-secondary-text mt-1">
                    Verified in-person support spaces from public directory
                  </p>
                </div>
              </TiltCard>

              <TiltCard maxTilt={4} className="card p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-marigold-100 flex items-center justify-center text-marigold-800 flex-shrink-0">
                  <BookOpen size={22} />
                </div>
                <div>
                  <p className="text-xs font-ui font-semibold uppercase tracking-wider text-secondary-text">
                    Published Wellness Resources
                  </p>
                  <p className="text-2xl font-heading font-bold text-aubergine mt-0.5">
                    {totalResources} Guides &amp; Articles
                  </p>
                  <p className="text-xs text-secondary-text mt-1">
                    Curated self-care, mindfulness, and academic resilience library
                  </p>
                </div>
              </TiltCard>

              <TiltCard tone="lavender" maxTilt={4} className="card-lavender p-6 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-aubergine flex-shrink-0 shadow-sm">
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <p className="text-sm font-heading font-bold text-aubergine">
                    Full Institutional Analytics
                  </p>
                  <p className="text-xs text-secondary-text mt-1 leading-relaxed">
                    {isAdmin
                      ? 'You are signed in as Administrator—view deeper trend charts inside your Analytics console.'
                      : 'University administrators can review anonymised platform engagement in the Admin Portal.'}
                  </p>
                  <Link
                    to={isAdmin ? '/admin/analytics' : '/login/admin'}
                    className="inline-flex items-center gap-1 text-xs font-ui font-semibold text-aubergine hover:underline mt-2"
                  >
                    {isAdmin ? 'Open Admin Analytics' : 'Administrator Sign In'}
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </TiltCard>
            </div>
          </div>
        </div>
      </section>

      {/* Impact Pillars */}
      <section className="py-16 px-6 bg-white border-t border-ice-silver/80">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="section-title">How WELLORA Measures Outcomes</h2>
            <p className="section-subtitle mx-auto">
              Every feature is built to balance compassionate care with ethical privacy standards.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {impactPillars.map((pillar, idx) => (
              <TiltCard
                key={pillar.title}
                tone="lavender"
                maxTilt={5}
                className="card p-7 bg-lavender-light/40 border-lavender h-full"
              >
                <span className="font-heading text-3xl font-bold text-marigold-600 block mb-3">
                  0{idx + 1}
                </span>
                <h3 className="text-lg font-heading font-bold text-aubergine mb-2">{pillar.title}</h3>
                <p className="text-sm text-secondary-text leading-relaxed">{pillar.desc}</p>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
