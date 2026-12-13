import React from 'react';

interface ChartCardProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const ChartCard: React.FC<ChartCardProps> = ({
  title, subtitle, children, action, className = ''
}) => (
  <div className={`card p-6 transition-all duration-300 hover:shadow-card-hover hover:border-lavender-muted ${className}`}>
    <div className="flex items-start justify-between gap-3 mb-5">
      <div>
        <h3 className="text-base font-ui font-bold text-aubergine">{title}</h3>
        {subtitle && <p className="text-xs text-secondary-text mt-0.5">{subtitle}</p>}
      </div>
      {action && <div className="flex-shrink-0">{action}</div>}
    </div>
    {children}
  </div>
);
