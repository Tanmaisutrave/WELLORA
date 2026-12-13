import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({ page, pageSize, total, onPageChange }) => {
  const totalPages = Math.ceil(total / pageSize);
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);

  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(p => {
    return p === 1 || p === totalPages || Math.abs(p - page) <= 1;
  });

  return (
    <div className="flex items-center justify-between px-1 py-3.5">
      <p className="text-xs font-ui text-secondary-text">
        Showing <span className="font-semibold text-aubergine">{start}–{end}</span> of{' '}
        <span className="font-semibold text-aubergine">{total}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="p-1.5 rounded-lg border border-ice-silver text-secondary-text hover:bg-lavender hover:text-aubergine disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
        </button>

        {pages.map((p, i) => {
          const prev = pages[i - 1];
          return (
            <React.Fragment key={p}>
              {prev && p - prev > 1 && (
                <span className="px-1 text-secondary-text text-sm">…</span>
              )}
              <button
                onClick={() => onPageChange(p)}
                className={`w-8 h-8 text-xs font-ui rounded-lg border transition-all ${
                  p === page
                    ? 'bg-aubergine text-white border-aubergine font-semibold shadow-sm'
                    : 'border-ice-silver text-secondary-text hover:bg-lavender hover:text-aubergine'
                }`}
              >
                {p}
              </button>
            </React.Fragment>
          );
        })}

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="p-1.5 rounded-lg border border-ice-silver text-secondary-text hover:bg-lavender hover:text-aubergine disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Next page"
        >
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  );
};
