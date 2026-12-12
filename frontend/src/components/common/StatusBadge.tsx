import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  className?: string;
}

const variantMap: Record<string, string> = {
  success: 'bg-success/10 text-success',
  completed: 'bg-success/10 text-success',
  confirmed: 'bg-success/10 text-success',
  active: 'bg-success/10 text-success',
  available: 'bg-success/10 text-success',
  attended: 'bg-success/10 text-success',
  registered: 'bg-primary/10 text-primary',
  enrolled: 'bg-primary/10 text-primary',
  'in-progress': 'bg-primary/10 text-primary',
  pending: 'bg-warning/15 text-warning',
  upcoming: 'bg-warning/15 text-warning',
  waitlisted: 'bg-warning/15 text-warning',
  error: 'bg-error/10 text-error',
  cancelled: 'bg-error/10 text-error',
  missed: 'bg-error/10 text-error',
  rescheduled: 'bg-error/10 text-error',
  busy: 'bg-warning/15 text-warning',
  offline: 'bg-secondary-text/10 text-secondary-text',
  neutral: 'bg-secondary-text/10 text-secondary-text',
  info: 'bg-teal/10 text-teal',
  warning: 'bg-warning/15 text-warning',
};

const labelMap: Record<string, string> = {
  'in-progress': 'In Progress',
  'face-to-face': 'Face to Face',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', className = '' }) => {
  const variant = variantMap[status.toLowerCase()] ?? variantMap.neutral;
  const label = labelMap[status.toLowerCase()] ?? status.charAt(0).toUpperCase() + status.slice(1);

  const sizeClass = size === 'sm' ? 'px-1.5 py-0.5 text-xs' : 'px-2 py-0.5 text-xs';

  return (
    <span className={`badge font-semibold ${variant} ${sizeClass} ${className}`}>
      {label}
    </span>
  );
};
