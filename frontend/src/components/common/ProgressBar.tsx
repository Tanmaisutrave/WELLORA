import React from 'react';

interface ProgressBarProps {
  value: number; // 0–100
  max?: number;
  size?: 'sm' | 'md' | 'lg';
  color?: 'primary' | 'success' | 'warning' | 'error' | 'teal';
  showLabel?: boolean;
  className?: string;
  label?: string;
}

const colorMap = {
  primary: 'bg-primary',
  teal: 'bg-teal',
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-error',
};

const heightMap = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
};

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value, max = 100, size = 'md', color = 'primary', showLabel = false, className = '', label
}) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  return (
    <div className={className}>
      {(label || showLabel) && (
        <div className="flex justify-between items-center mb-1">
          {label && <span className="text-xs text-secondary-text">{label}</span>}
          {showLabel && <span className="text-xs font-medium text-main-text">{Math.round(percentage)}%</span>}
        </div>
      )}
      <div className={`w-full bg-border rounded-full overflow-hidden ${heightMap[size]}`}>
        <div
          className={`${heightMap[size]} ${colorMap[color]} rounded-full transition-all duration-500`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
};
