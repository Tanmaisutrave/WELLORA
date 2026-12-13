import React from 'react';

interface Props {
  rows?: number;
  className?: string;
}

export const LoadingSkeleton: React.FC<Props> = ({ rows = 3, className = '' }) => (
  <div className={`space-y-3.5 ${className}`}>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="card p-5 skeleton-shimmer">
        <div className="flex items-center gap-4">
          <div className="w-11 h-11 bg-lavender rounded-xl flex-shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-3.5 bg-lavender rounded-full w-3/4" />
            <div className="h-3 bg-ice-silver/70 rounded-full w-1/2" />
          </div>
          <div className="w-16 h-6 bg-lavender/80 rounded-full" />
        </div>
      </div>
    ))}
  </div>
);

interface TableSkeletonProps {
  rows?: number;
  cols?: number;
}
export const TableSkeleton: React.FC<TableSkeletonProps> = ({ rows = 5, cols = 4 }) => (
  <div className="card overflow-hidden skeleton-shimmer">
    <table className="table">
      <thead>
        <tr>
          {Array.from({ length: cols }).map((_, i) => (
            <th key={i}><div className="h-3 bg-lavender-muted/60 rounded-full w-24" /></th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }).map((_, r) => (
          <tr key={r}>
            {Array.from({ length: cols }).map((_, c) => (
              <td key={c}><div className="h-3 bg-ice-silver/60 rounded-full w-full max-w-[120px]" /></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
