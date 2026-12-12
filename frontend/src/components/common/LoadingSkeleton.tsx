import React from 'react';

interface Props {
  rows?: number;
  className?: string;
}

export const LoadingSkeleton: React.FC<Props> = ({ rows = 3, className = '' }) => (
  <div className={`space-y-3 ${className}`}>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="card p-4 animate-pulse">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-border/60 rounded-lg flex-shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 bg-border/60 rounded w-3/4" />
            <div className="h-3 bg-border/40 rounded w-1/2" />
          </div>
          <div className="w-16 h-6 bg-border/40 rounded-full" />
        </div>
      </div>
    ))}
  </div>
);

// Table-specific skeleton used by DataTable
interface TableSkeletonProps {
  rows?: number;
  cols?: number;
}
export const TableSkeleton: React.FC<TableSkeletonProps> = ({ rows = 5, cols = 4 }) => (
  <div className="card overflow-hidden animate-pulse">
    <table className="table">
      <thead>
        <tr>
          {Array.from({ length: cols }).map((_, i) => (
            <th key={i}><div className="h-3 bg-border/60 rounded w-24" /></th>
          ))}
        </tr>
      </thead>
      <tbody>
        {Array.from({ length: rows }).map((_, r) => (
          <tr key={r}>
            {Array.from({ length: cols }).map((_, c) => (
              <td key={c}><div className="h-3 bg-border/40 rounded w-full max-w-[120px]" /></td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
