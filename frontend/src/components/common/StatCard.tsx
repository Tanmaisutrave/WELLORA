import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: { value: number; label: string };
  icon?: React.ReactNode;
  color?: 'primary' | 'teal' | 'success' | 'warning' | 'error';
  className?: string;
}

const colorMap = {
  primary: 'bg-primary/8 text-primary',
  teal: 'bg-teal/10 text-teal',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  error: 'bg-error/10 text-error',
};

export const StatCard: React.FC<StatCardProps> = ({
  title, value, subtitle, trend, icon, color = 'primary', className = ''
}) => {
  const TrendIcon = trend
    ? trend.value > 0 ? TrendingUp : trend.value < 0 ? TrendingDown : Minus
    : null;

  const trendColor = trend
    ? trend.value > 0 ? 'text-success' : trend.value < 0 ? 'text-error' : 'text-secondary-text'
    : '';

  return (
    <div className={`card p-5 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-secondary-text uppercase tracking-wider truncate">{title}</p>
          <p className="mt-2 text-3xl font-heading font-bold text-main-text">{value}</p>
          {subtitle && (
            <p className="mt-1 text-xs text-secondary-text">{subtitle}</p>
          )}
          {trend && TrendIcon && (
            <div className={`flex items-center gap-1 mt-2 ${trendColor}`}>
              <TrendIcon size={12} />
              <span className="text-xs font-medium">{Math.abs(trend.value)}% {trend.label}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={`flex-shrink-0 p-2.5 rounded-lg ${colorMap[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};
