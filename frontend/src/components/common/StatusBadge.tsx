import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  className?: string;
}

const variantMap: Record<string, string> = {
  success: 'bg-success/12 text-success border border-success/20',
  completed: 'bg-success/12 text-success border border-success/20',
  confirmed: 'bg-success/12 text-success border border-success/20',
  active: 'bg-success/12 text-success border border-success/20',
  available: 'bg-success/12 text-success border border-success/20',
  attended: 'bg-success/12 text-success border border-success/20',
  registered: 'bg-lavender text-aubergine border border-lavender-muted',
  enrolled: 'bg-lavender text-aubergine border border-lavender-muted',
  'in-progress': 'bg-lavender text-aubergine border border-lavender-muted',
  pending: 'bg-marigold-100 text-marigold-800 border border-marigold-200',
  upcoming: 'bg-marigold-100 text-marigold-800 border border-marigold-200',
  waitlisted: 'bg-marigold-100 text-marigold-800 border border-marigold-200',
  error: 'bg-error/10 text-error border border-error/20',
  cancelled: 'bg-error/10 text-error border border-error/20',
  missed: 'bg-error/10 text-error border border-error/20',
  rescheduled: 'bg-error/10 text-error border border-error/20',
  busy: 'bg-marigold-100 text-marigold-800 border border-marigold-200',
  offline: 'bg-platinum text-secondary-text border border-ice-silver',
  neutral: 'bg-platinum text-secondary-text border border-ice-silver',
  info: 'bg-mocha-soft text-mocha border border-mocha/20',
  warning: 'bg-marigold-100 text-marigold-800 border border-marigold-200',
};

const labelMap: Record<string, string> = {
  'in-progress': 'In Progress',
  'face-to-face': 'Face to Face',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md', className = '' }) => {
  const variant = variantMap[status.toLowerCase()] ?? variantMap.neutral;
  const label = labelMap[status.toLowerCase()] ?? status.charAt(0).toUpperCase() + status.slice(1);

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';

  return (
    <span className={`badge font-ui font-semibold ${variant} ${sizeClass} ${className}`}>
      {label}
    </span>
  );
};
