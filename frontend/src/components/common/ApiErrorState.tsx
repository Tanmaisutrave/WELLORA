import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  error: string;
  onRetry?: () => void;
  className?: string;
}

export const ApiErrorState: React.FC<Props> = ({ error, onRetry, className = '' }) => (
  <div className={`card p-8 text-center ${className}`}>
    <div className="w-12 h-12 bg-error/10 rounded-full flex items-center justify-center mx-auto mb-3">
      <AlertCircle size={22} className="text-error" />
    </div>
    <p className="font-semibold text-main-text mb-1">Something went wrong</p>
    <p className="text-sm text-secondary-text mb-4">{error}</p>
    {onRetry && (
      <button onClick={onRetry} className="btn-secondary btn-sm mx-auto">
        <RefreshCw size={14} />Try again
      </button>
    )}
  </div>
);
