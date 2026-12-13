import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface Props {
  error: string;
  onRetry?: () => void;
  className?: string;
}

export const ApiErrorState: React.FC<Props> = ({ error, onRetry, className = '' }) => (
  <div className={`card p-8 text-center ${className}`}>
    <div className="w-12 h-12 bg-error/10 rounded-2xl flex items-center justify-center mx-auto mb-3.5">
      <AlertCircle size={22} className="text-error" />
    </div>
    <p className="font-heading font-bold text-lg text-aubergine mb-1">Unable to load data</p>
    <p className="text-sm text-secondary-text mb-5 max-w-md mx-auto">{error}</p>
    {onRetry && (
      <button onClick={onRetry} className="btn-secondary btn-sm mx-auto">
        <RefreshCw size={14} />Try again
      </button>
    )}
  </div>
);
