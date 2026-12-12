import React from 'react';

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon, title, description, action, className = ''
}) => (
  <div className={`flex flex-col items-center justify-center py-16 px-6 text-center ${className}`}>
    {icon && (
      <div className="mb-4 p-4 bg-mint rounded-full text-primary">
        {icon}
      </div>
    )}
    <h3 className="text-base font-heading font-semibold text-main-text">{title}</h3>
    {description && (
      <p className="mt-1 text-sm text-secondary-text max-w-sm">{description}</p>
    )}
    {action && <div className="mt-5">{action}</div>}
  </div>
);
