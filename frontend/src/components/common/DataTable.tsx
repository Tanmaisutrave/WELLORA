import React from 'react';
import { EmptyState } from './EmptyState';
import { TableSkeleton } from './LoadingSkeleton';
import { Pagination } from './Pagination';
import { FileText } from 'lucide-react';

export interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  isLoading?: boolean;
  emptyMessage?: string;
  emptyDescription?: string;
  page?: number;
  pageSize?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  keyExtractor: (item: T) => string;
}

export function DataTable<T>({
  columns, data, isLoading = false,
  emptyMessage = 'No records found',
  emptyDescription,
  page, pageSize, total, onPageChange,
  keyExtractor,
}: DataTableProps<T>) {
  if (isLoading) return <TableSkeleton rows={5} cols={columns.length} />;

  if (data.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={<FileText size={28} />}
          title={emptyMessage}
          description={emptyDescription}
        />
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      <div className="table-container border-0 rounded-none">
        <table className="table">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col.key} className={col.className}>{col.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map(item => (
              <tr key={keyExtractor(item)} className="transition-colors">
                {columns.map(col => (
                  <td key={col.key} className={col.className}>
                    {col.render ? col.render(item) : ((item as Record<string, unknown>)[col.key] as React.ReactNode)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {page !== undefined && pageSize !== undefined && total !== undefined && onPageChange && (
        <div className="px-5 border-t border-ice-silver">
          <Pagination page={page} pageSize={pageSize} total={total} onPageChange={onPageChange} />
        </div>
      )}
    </div>
  );
}
