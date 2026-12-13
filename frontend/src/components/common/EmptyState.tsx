import React from 'react';
import { motion } from 'framer-motion';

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
  <motion.div
    initial={{ opacity: 0, y: 10 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.35 }}
    className={`relative flex flex-col items-center justify-center py-16 px-6 text-center overflow-hidden ${className}`}
  >
    <div
      aria-hidden="true"
      className="pointer-events-none absolute w-52 h-52 rounded-full bg-lavender/45 blur-3xl"
    />
    {icon && (
      <div className="relative mb-4 p-4 bg-gradient-to-br from-lavender to-lavender-light rounded-2xl text-aubergine shadow-card border border-lavender-muted/60">
        {icon}
      </div>
    )}
    <h3 className="relative text-lg font-heading font-bold text-aubergine">{title}</h3>
    {description && (
      <p className="relative mt-1.5 text-sm text-secondary-text max-w-sm leading-relaxed">{description}</p>
    )}
    {action && <div className="relative mt-5">{action}</div>}
  </motion.div>
);
