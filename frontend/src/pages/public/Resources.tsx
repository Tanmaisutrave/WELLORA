import React, { useState } from 'react';
import { FileText, Video, BookOpen, ClipboardList, Headphones, Clock, ExternalLink, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApi } from '../../hooks/useApi';
import { resourceService } from '../../services/resourceService';
import { SearchBar } from '../../components/common/SearchBar';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import { Modal } from '../../components/common/Modal';
import { TiltCard } from '../../components/common/TiltCard';
import { SpotlightSection } from '../../components/common/MouseSpotlight';
import type { Resource, ResourceCategory, ResourceType } from '../../types';

const categoryLabels: Record<ResourceCategory | 'all', string> = {
  all: 'All Topics',
  anxiety: 'Anxiety',
  stress: 'Stress',
  mindfulness: 'Mindfulness',
  'self-care': 'Self-Care',
  sleep: 'Sleep',
  academic: 'Academic',
  relationships: 'Relationships',
  depression: 'Depression',
  crisis: 'Crisis Support',
};

const typeIcons: Record<ResourceType, React.ReactNode> = {
  article: <FileText size={14} />,
  video: <Video size={14} />,
  guide: <BookOpen size={14} />,
  worksheet: <ClipboardList size={14} />,
  podcast: <Headphones size={14} />,
};

const typeColors: Record<ResourceType, string> = {
  article: 'bg-lavender text-aubergine',
  video: 'bg-marigold-100 text-marigold-800',
  guide: 'bg-success/10 text-success',
  worksheet: 'bg-mocha-soft text-mocha',
  podcast: 'bg-error/10 text-error',
};

export const Resources: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ResourceCategory | 'all'>('all');
  const [type, setType] = useState<ResourceType | 'all'>('all');
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);

  const { data, isLoading, error, refetch } = useApi(
    () => resourceService.list({ page_size: 100 }),
    []
  );
  const allResources: Resource[] = data?.items ?? [];

  const filtered = allResources.filter(r => {
    const q = search.toLowerCase();
    const matchSearch =
      !search ||
      r.title.toLowerCase().includes(q) ||
      r.description.toLowerCase().includes(q) ||
      r.tags.some(t => t.toLowerCase().includes(q));
    const matchCat = category === 'all' || r.category === category;
    const matchType = type === 'all' || r.type === type;
    return matchSearch && matchCat && matchType;
  });

  const featured = allResources.filter(r => r.isFeatured);

  return (
    <div className="bg-ivory">
      {/* Interactive Editorial Header */}
      <SpotlightSection
        tone="lavender"
        showGridReveal
        className="overflow-hidden bg-gradient-to-b from-lavender-light via-ivory to-ivory pt-16 pb-12 px-6 border-b border-ice-silver/70"
      >
        <div className="max-w-5xl mx-auto text-center">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-ice-silver text-aubergine text-xs font-ui font-semibold mb-4 shadow-sm">
            <Sparkles size={13} className="text-marigold-600" />
            Curated Student Library
          </span>
          <h1 className="text-4xl md:text-5xl font-heading font-bold text-aubergine">
            Wellness <span className="font-editorial italic font-semibold text-aubergine-600">Resources</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-secondary-text max-w-2xl mx-auto leading-relaxed">
            Curated guides, articles, worksheets, and mindfulness practices to help manage academic stress and nurture healthy daily habits.
          </p>

          {/* Search & Type Row */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl mx-auto">
            <SearchBar
              value={search}
              onChange={setSearch}
              placeholder="Search resources, topics, or keywords..."
              className="flex-1"
            />
            <select
              aria-label="Filter by resource type"
              value={type}
              onChange={e => setType(e.target.value as ResourceType | 'all')}
              className="form-input sm:w-44 cursor-pointer"
            >
              <option value="all">All Formats</option>
              {(['article', 'guide', 'worksheet', 'video', 'podcast'] as ResourceType[]).map(t => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </div>

          {/* Interactive Category Pills */}
          <div className="flex flex-wrap justify-center gap-2 mt-6">
            {Object.entries(categoryLabels).map(([k, label]) => {
              const active = category === k;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCategory(k as ResourceCategory | 'all')}
                  className={`px-4 py-1.5 rounded-full text-xs font-ui font-semibold transition-all ${
                    active
                      ? 'bg-aubergine text-white shadow-card'
                      : 'bg-white text-secondary-text border border-ice-silver hover:border-aubergine/30 hover:text-aubergine'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </SpotlightSection>

      {/* Featured Resources */}
      {featured.length > 0 && category === 'all' && !search && type === 'all' && (
        <section className="py-12 px-6 bg-white border-b border-ice-silver/70">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-heading font-bold text-aubergine">Featured Guides</h2>
              <span className="text-xs font-ui text-secondary-text">Recommended starting points</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {featured.map((r, idx) => (
                <motion.div
                  key={r.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedResource(r)}
                    className="text-left block w-full h-full"
                  >
                    <TiltCard
                      tone="lavender"
                      wrapperClassName="h-full"
                      className="card-lavender p-5 h-full flex flex-col justify-between"
                    >
                      <div>
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold mb-3 ${typeColors[r.type]}`}>
                          {typeIcons[r.type]}
                          <span className="capitalize">{r.type}</span>
                        </div>
                        <h3 className="text-base font-heading font-bold text-aubergine mb-2 leading-snug">
                          {r.title}
                        </h3>
                        <p className="text-xs text-secondary-text line-clamp-3 leading-relaxed">{r.description}</p>
                      </div>
                      <div className="flex items-center justify-between mt-4 pt-3 border-t border-lavender-muted/60 text-[11px] font-ui text-secondary-text">
                        <span>{categoryLabels[r.category]}</span>
                        {r.readTime && (
                          <span className="inline-flex items-center gap-1">
                            <Clock size={11} /> {r.readTime} min
                          </span>
                        )}
                      </div>
                    </TiltCard>
                  </button>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* All Filtered Resources */}
      <section className="section">
        <div className="max-w-7xl mx-auto">
          {isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : error ? (
            <ApiErrorState error={error} onRetry={refetch} />
          ) : filtered.length === 0 ? (
            <div className="card py-16 px-6 text-center bg-white">
              <div className="w-12 h-12 rounded-2xl bg-lavender text-aubergine flex items-center justify-center mx-auto mb-3">
                <BookOpen size={22} />
              </div>
              <p className="font-heading font-bold text-lg text-aubergine">No matching resources</p>
              <p className="text-sm text-secondary-text mt-1">
                Try clearing your search or selecting another topic filter.
              </p>
              <button
                type="button"
                onClick={() => { setSearch(''); setCategory('all'); setType('all'); }}
                className="btn-secondary btn-sm mt-5 rounded-full"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-heading font-bold text-aubergine">
                  {category === 'all' ? 'All Resources' : categoryLabels[category]}
                </h2>
                <span className="text-xs font-ui font-medium text-secondary-text">
                  {filtered.length} {filtered.length === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filtered.map((r, idx) => (
                  <motion.div
                    key={r.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.35, delay: Math.min(idx * 0.03, 0.24) }}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedResource(r)}
                      className="text-left w-full h-full block"
                    >
                      <TiltCard
                        wrapperClassName="h-full"
                        className="card p-6 h-full bg-white flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold ${typeColors[r.type]}`}>
                              {typeIcons[r.type]}
                              <span className="capitalize">{r.type}</span>
                            </span>
                            <span className="text-[11px] font-ui font-medium text-mocha bg-mocha-soft px-2.5 py-0.5 rounded-full">
                              {categoryLabels[r.category]}
                            </span>
                          </div>
                          <h3 className="text-lg font-heading font-bold text-aubergine mb-2 leading-snug">
                            {r.title}
                          </h3>
                          <p className="text-sm text-secondary-text line-clamp-3 leading-relaxed">
                            {r.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between mt-5 pt-4 border-t border-ice-silver/70 text-xs font-ui text-secondary-text">
                          <span className="truncate">{r.author ? `By ${r.author}` : 'WELLORA Editorial'}</span>
                          {r.readTime && (
                            <span className="inline-flex items-center gap-1 flex-shrink-0">
                              <Clock size={12} /> {r.readTime} min read
                            </span>
                          )}
                        </div>
                      </TiltCard>
                    </button>
                  </motion.div>
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {/* Resource Preview Modal */}
      <Modal
        isOpen={Boolean(selectedResource)}
        onClose={() => setSelectedResource(null)}
        title={selectedResource?.title}
        size="lg"
      >
        {selectedResource && (
          <div className="p-6 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-ui font-semibold ${typeColors[selectedResource.type]}`}>
                {typeIcons[selectedResource.type]}
                <span className="capitalize">{selectedResource.type}</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-lavender-light text-aubergine text-xs font-ui font-medium">
                {categoryLabels[selectedResource.category]}
              </span>
              {selectedResource.readTime && (
                <span className="inline-flex items-center gap-1 text-xs font-ui text-secondary-text ml-auto">
                  <Clock size={13} /> {selectedResource.readTime} min read
                </span>
              )}
            </div>

            <p className="text-sm text-main-text leading-relaxed">
              {selectedResource.description}
            </p>

            {selectedResource.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {selectedResource.tags.map(tag => (
                  <span
                    key={tag}
                    className="px-2.5 py-0.5 rounded-full bg-ivory border border-ice-silver text-[11px] font-ui text-secondary-text"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-4 border-t border-ice-silver flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-secondary-text">
                {selectedResource.author ? `Authored by ${selectedResource.author}` : 'WELLORA Campus Wellbeing Library'}
              </span>
              {selectedResource.url && (
                <a
                  href={selectedResource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-marigold btn-sm rounded-full"
                >
                  Open Resource <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Disclaimer */}
      <section className="py-8 px-6 bg-lavender-light/70 border-t border-ice-silver">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-xs sm:text-sm text-secondary-text">
            <strong className="text-aubergine font-ui">Note:</strong> These resources are for informational and self-guided wellness purposes only and do not replace clinical advice.
          </p>
        </div>
      </section>
    </div>
  );
};
