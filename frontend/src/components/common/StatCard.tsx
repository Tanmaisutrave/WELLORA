import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { TiltCard } from './TiltCard';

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
  primary: 'bg-lavender text-aubergine',
  teal: 'bg-mocha-soft text-mocha',
  success: 'bg-success/10 text-success',
  warning: 'bg-marigold-100 text-marigold-700',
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
    <TiltCard maxTilt={4} className={`card p-5 sm:p-6 ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-ui font-semibold text-secondary-text uppercase tracking-wider leading-snug">
            {title}
          </p>
          <p className="mt-2 text-2xl sm:text-3xl font-heading font-bold text-aubergine tracking-tight whitespace-nowrap">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs text-secondary-text leading-snug">{subtitle}</p>
          )}
          {trend && TrendIcon && (
            <div className={`inline-flex items-center gap-1 mt-2.5 px-2 py-0.5 rounded-full bg-lavender-light text-xs font-ui font-semibold ${trendColor}`}>
              <TrendIcon size={12} />
              <span>{trend.value > 0 ? '+' : ''}{trend.value}% {trend.label}</span>
            </div>
          )}
        </div>
        {icon && (
          <div className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3 ${colorMap[color]}`}>
            {icon}
          </div>
        )}
      </div>
    </TiltCard>
  );
};
