import React, { useState } from 'react';
import { FileText, Video, BookOpen, ClipboardList, Headphones, Search } from 'lucide-react';
import { useApi } from '../../hooks/useApi';
import { resourceService } from '../../services/resourceService';
import { LoadingSkeleton } from '../../components/common/LoadingSkeleton';
import { ApiErrorState } from '../../components/common/ApiErrorState';
import type { Resource, ResourceCategory, ResourceType } from '../../types';

const categoryLabels: Record<ResourceCategory | 'all', string> = {
  all: 'All Topics',
  anxiety: 'Anxiety',
  depression: 'Depression',
  stress: 'Stress',
  relationships: 'Relationships',
  sleep: 'Sleep',
  mindfulness: 'Mindfulness',
  'self-care': 'Self-Care',
  crisis: 'Crisis Support',
  academic: 'Academic',
};

const typeIcons: Record<ResourceType, React.ReactNode> = {
  article: <FileText size={14} />,
  video: <Video size={14} />,
  guide: <BookOpen size={14} />,
  worksheet: <ClipboardList size={14} />,
  podcast: <Headphones size={14} />,
};

const typeColors: Record<ResourceType, string> = {
  article: 'bg-primary/10 text-primary',
  video: 'bg-teal/10 text-teal',
  guide: 'bg-success/10 text-success',
  worksheet: 'bg-warning/10 text-warning',
  podcast: 'bg-error/10 text-error',
};

export const Resources: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ResourceCategory | 'all'>('all');
  const [type, setType] = useState<ResourceType | 'all'>('all');

  const { data, isLoading, error, refetch } = useApi(
    () => resourceService.list({ page_size: 100 }),
    []
  );
  const allResources: Resource[] = data?.items ?? [];

  const filtered = allResources.filter(r => {
    const matchSearch = !search || r.title.toLowerCase().includes(search.toLowerCase()) || r.description.toLowerCase().includes(search.toLowerCase());
    const matchCat = category === 'all' || r.category === category;
    const matchType = type === 'all' || r.type === type;
    return matchSearch && matchCat && matchType;
  });

  const featured = allResources.filter(r => r.isFeatured);

  return (
    <div className="bg-ivory">
      {/* Hero */}
      <section className="bg-primary py-20 px-6">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-heading font-bold text-white mb-5">Resources & Awareness</h1>
          <p className="text-lg text-white/70 max-w-2xl mx-auto">
            Evidence-based articles, guides, worksheets and resources to support your mental health and wellbeing.
          </p>
        </div>
      </section>

      {/* Featured */}
      <section className="py-14 px-6 bg-white">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-xl font-heading font-bold text-main-text mb-6">Featured Resources</h2>
          {isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ApiErrorState error={error} onRetry={refetch} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {featured.map(r => (
                <div key={r.id} className="card-hover p-5 group cursor-pointer">
                  <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-semibold mb-3 ${typeColors[r.type]}`}>
                    {typeIcons[r.type]}
                    {r.type.charAt(0).toUpperCase() + r.type.slice(1)}
                  </div>
                  <h4 className="font-heading font-semibold text-main-text text-sm mb-2 group-hover:text-primary transition-colors">
                    {r.title}
                  </h4>
                  <p className="text-xs text-secondary-text line-clamp-3 leading-relaxed">{r.description}</p>
                  <div className="flex items-center justify-between mt-4">
                    {r.readTime && <span className="text-xs text-secondary-text">{r.readTime} min read</span>}
                    <span className="text-xs text-secondary-text">{categoryLabels[r.category]}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Search & Filter */}
      <section className="py-14 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary-text" />
              <input
                type="text"
                placeholder="Search resources..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="form-input pl-9"
              />
            </div>
            <select
              value={category}
              onChange={e => setCategory(e.target.value as ResourceCategory | 'all')}
              className="form-input w-full md:w-48"
            >
              {Object.entries(categoryLabels).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
            <select
              value={type}
              onChange={e => setType(e.target.value as ResourceType | 'all')}
              className="form-input w-full md:w-40"
            >
              <option value="all">All Types</option>
              {(['article', 'guide', 'worksheet', 'video', 'podcast'] as ResourceType[]).map(t => (
                <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : error ? (
            <ApiErrorState error={error} onRetry={refetch} />
          ) : filtered.length === 0 ? (
            <div className="card py-16 text-center">
              <BookOpen size={32} className="text-secondary-text mx-auto mb-3" />
              <p className="font-semibold text-main-text">No resources found</p>
              <p className="text-sm text-secondary-text mt-1">Try adjusting your search or filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map(r => (
                <div key={r.id} className="card-hover p-5 cursor-pointer group">
                  <div className="flex items-start justify-between mb-3">
                    <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-xs font-semibold ${typeColors[r.type]}`}>
                      {typeIcons[r.type]}
                      {r.type.charAt(0).toUpperCase() + r.type.slice(1)}
                    </div>
                    <span className="text-xs text-secondary-text bg-ivory px-2 py-0.5 rounded">
                      {categoryLabels[r.category]}
                    </span>
                  </div>
                  <h4 className="font-heading font-semibold text-main-text mb-2 group-hover:text-primary transition-colors">
                    {r.title}
                  </h4>
                  <p className="text-sm text-secondary-text line-clamp-3 leading-relaxed">{r.description}</p>
                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-border">
                    <span className="text-xs text-secondary-text">{r.author && `By ${r.author}`}</span>
                    {r.readTime && <span className="text-xs text-secondary-text">{r.readTime} min read</span>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Disclaimer */}
      <section className="py-8 px-6 bg-warning/5 border-t border-warning/20">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-sm text-secondary-text">
            <strong className="text-main-text">Note:</strong> These resources are for general informational purposes only and do not constitute clinical advice. If you are experiencing a mental health crisis, please seek professional support immediately.
          </p>
        </div>
      </section>
    </div>
  );
};
