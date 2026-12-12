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
  <div className={`card p-5 ${className}`}>
    <div className="flex items-start justify-between mb-5">
      <div>
        <h3 className="text-sm font-heading font-semibold text-main-text">{title}</h3>
        {subtitle && <p className="text-xs text-secondary-text mt-0.5">{subtitle}</p>}
      </div>
      {action && <div>{action}</div>}
    </div>
    {children}
  </div>
);
