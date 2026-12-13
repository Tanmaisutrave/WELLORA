import React from 'react';
import { motion } from 'framer-motion';

interface WellnessScoreRingProps {
  score: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  accent?: 'aubergine-marigold' | 'marigold' | 'aubergine';
  className?: string;
}

/**
 * Animated radial SVG progress ring in WELLORA's Deep Aubergine & Marigold palette.
 */
export const WellnessScoreRing: React.FC<WellnessScoreRingProps> = ({
  score,
  max = 100,
  size = 136,
  strokeWidth = 11,
  label,
  sublabel,
  accent = 'aubergine-marigold',
  className = '',
}) => {
  const clamped = Math.min(max, Math.max(0, score));
  const pct = max > 0 ? clamped / max : 0;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct);
  const gradId = React.useId();

  const strokeColor =
    accent === 'marigold'
      ? '#EAAA00'
      : accent === 'aubergine'
      ? '#3A0F34'
      : `url(#${gradId})`;

  return (
    <div className={`relative inline-flex items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3A0F34" />
            <stop offset="60%" stopColor="#78346E" />
            <stop offset="100%" stopColor="#EAAA00" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E6E0F0"
          strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: dashOffset }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span className="text-2xl font-ui font-extrabold text-aubergine leading-none">
          {label ?? Math.round(clamped)}
        </span>
        {sublabel && (
          <span className="text-[11px] font-ui font-medium text-secondary-text mt-1">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
};
