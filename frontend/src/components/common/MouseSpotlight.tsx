import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

function useCanUsePointerEffects(): boolean {
  const prefersReduced = useReducedMotion();
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReduced) {
      setEnabled(false);
      return;
    }
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setEnabled(!mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, [prefersReduced]);

  return enabled;
}

interface AmbientMouseGlowProps {
  variant?: 'public' | 'workspace' | 'auth';
}

/**
 * Global ambient mouse-follow spotlight layered softly across layouts.
 * Automatically disables on touch devices and when prefers-reduced-motion is active.
 */
export const AmbientMouseGlow: React.FC<AmbientMouseGlowProps> = ({ variant = 'public' }) => {
  const enabled = useCanUsePointerEffects();
  const rawX = useMotionValue(-600);
  const rawY = useMotionValue(-600);
  const smoothX = useSpring(rawX, { stiffness: 110, damping: 24, mass: 0.45 });
  const smoothY = useSpring(rawY, { stiffness: 110, damping: 24, mass: 0.45 });

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      rawX.set(e.clientX);
      rawY.set(e.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [enabled, rawX, rawY]);

  const primaryBg = useMotionTemplate`radial-gradient(200px circle at ${smoothX}px ${smoothY}px, ${
    variant === 'workspace'
      ? 'rgba(234, 170, 0, 0.035) 0%, rgba(230, 224, 240, 0.06) 42%, rgba(230, 224, 240, 0.015) 68%, transparent 82%'
      : variant === 'auth'
      ? 'rgba(234, 170, 0, 0.045) 0%, rgba(120, 52, 110, 0.04) 42%, rgba(230, 224, 240, 0.015) 68%, transparent 82%'
      : 'rgba(234, 170, 0, 0.04) 0%, rgba(230, 224, 240, 0.08) 42%, rgba(230, 224, 240, 0.02) 68%, transparent 82%'
  })`;

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      <motion.div className="absolute inset-0" style={{ background: primaryBg }} />
    </div>
  );
};

interface SpotlightSectionProps {
  children: React.ReactNode;
  tone?: 'dark' | 'light' | 'lavender';
  showGridReveal?: boolean;
  className?: string;
}

/**
 * Cursor-reactive container lighting for hero banners, CTA sections, and editorial splits.
 * Illuminates a smooth radial aura and optional architectural grid mask around the pointer.
 */
export const SpotlightSection: React.FC<SpotlightSectionProps> = ({
  children,
  tone = 'dark',
  showGridReveal = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const enabled = useCanUsePointerEffects();
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(360);
  const mouseY = useMotionValue(220);
  const smoothX = useSpring(mouseX, { stiffness: 150, damping: 24, mass: 0.35 });
  const smoothY = useSpring(mouseY, { stiffness: 150, damping: 24, mass: 0.35 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || e.pointerType === 'touch' || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
    if (!hovered) setHovered(true);
  };

  const handlePointerLeave = () => {
    setHovered(false);
  };

  const auraBg = useMotionTemplate`radial-gradient(210px circle at ${smoothX}px ${smoothY}px, ${
    tone === 'dark'
      ? 'rgba(234, 170, 0, 0.09) 0%, rgba(230, 224, 240, 0.05) 42%, rgba(230, 224, 240, 0.015) 68%, transparent 82%'
      : tone === 'lavender'
      ? 'rgba(234, 170, 0, 0.06) 0%, rgba(58, 15, 52, 0.03) 44%, rgba(230, 224, 240, 0.02) 68%, transparent 82%'
      : 'rgba(234, 170, 0, 0.05) 0%, rgba(230, 224, 240, 0.10) 44%, rgba(230, 224, 240, 0.03) 68%, transparent 82%'
  })`;

  const gridMask = useMotionTemplate`radial-gradient(185px circle at ${smoothX}px ${smoothY}px, rgba(0, 0, 0, 0.85) 0%, rgba(0, 0, 0, 0.35) 48%, transparent 80%)`;

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative ${className}`}
    >
      {/* Static gentle ambient depth fallback (also visible on touch / initial load) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className={`absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl ${
            tone === 'dark' ? 'bg-marigold/10' : 'bg-marigold/12'
          }`}
        />
        <div
          className={`absolute -bottom-24 -left-24 w-96 h-96 rounded-full blur-3xl ${
            tone === 'dark' ? 'bg-lavender/10' : 'bg-lavender/50'
          }`}
        />
      </div>

      {/* Smooth pointer-reactive radial aura */}
      {enabled && (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: hovered ? 0.9 : 0.3 }}
          transition={{ duration: 0.35 }}
          className="pointer-events-none absolute inset-0"
          style={{ background: auraBg }}
        />
      )}

      {/* Architectural grid mask illuminated near cursor */}
      {enabled && showGridReveal && (
        <motion.div
          aria-hidden="true"
          animate={{ opacity: hovered ? 0.65 : 0.1 }}
          transition={{ duration: 0.35 }}
          className={`pointer-events-none absolute inset-0 ${
            tone === 'dark' ? 'bg-grid-aubergine' : 'bg-grid-light'
          }`}
          style={{
            maskImage: gridMask,
            WebkitMaskImage: gridMask,
          }}
        />
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
};
