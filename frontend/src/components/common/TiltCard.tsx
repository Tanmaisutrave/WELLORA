import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

interface TiltCardProps {
  children: React.ReactNode;
  className?: string;
  wrapperClassName?: string;
  maxTilt?: number;
  interactive?: boolean;
  tone?: 'light' | 'dark' | 'lavender';
}

/**
 * Lightweight 3D perspective card using Framer Motion springs + cursor spotlight.
 * Runs at 60fps via MotionValues without per-frame React re-renders.
 * Automatically disables tilt and spotlight on coarse pointers and reduced motion.
 */
export const TiltCard: React.FC<TiltCardProps> = ({
  children,
  className = '',
  wrapperClassName = '',
  maxTilt = 6,
  interactive = true,
  tone = 'light',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [canHover, setCanHover] = useState(false);
  const [hovering, setHovering] = useState(false);

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rawGlowX = useMotionValue(50);
  const rawGlowY = useMotionValue(50);

  const rotateX = useSpring(rawRotateX, { stiffness: 240, damping: 24, mass: 0.55 });
  const rotateY = useSpring(rawRotateY, { stiffness: 240, damping: 24, mass: 0.55 });
  const glowX = useSpring(rawGlowX, { stiffness: 200, damping: 26, mass: 0.4 });
  const glowY = useSpring(rawGlowY, { stiffness: 200, damping: 26, mass: 0.4 });

  useEffect(() => {
    if (!interactive || prefersReduced) {
      setCanHover(false);
      return;
    }
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setCanHover(!mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, [interactive, prefersReduced]);

  const spotlightBg = useMotionTemplate`radial-gradient(280px circle at ${glowX}% ${glowY}%, ${
    tone === 'dark'
      ? 'rgba(234, 170, 0, 0.20), rgba(230, 224, 240, 0.08) 45%, transparent 72%'
      : tone === 'lavender'
      ? 'rgba(234, 170, 0, 0.16), rgba(58, 15, 52, 0.05) 45%, transparent 72%'
      : 'rgba(234, 170, 0, 0.13), rgba(230, 224, 240, 0.28) 45%, transparent 72%'
  })`;

  const borderSheen = useMotionTemplate`radial-gradient(200px circle at ${glowX}% ${glowY}%, ${
    tone === 'dark' ? 'rgba(234, 170, 0, 0.45)' : 'rgba(58, 15, 52, 0.16)'
  }, transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canHover || e.pointerType === 'touch' || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    rawRotateY.set((px - 0.5) * maxTilt * 2);
    rawRotateX.set((0.5 - py) * maxTilt * 2);
    rawGlowX.set(px * 100);
    rawGlowY.set(py * 100);
    if (!hovering) setHovering(true);
  };

  const handlePointerLeave = () => {
    rawRotateX.set(0);
    rawRotateY.set(0);
    setHovering(false);
  };

  return (
    <div className={`perspective-1000 ${wrapperClassName}`}>
      <motion.div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={canHover ? { rotateX, rotateY } : undefined}
        animate={canHover ? { y: hovering ? -4 : 0 } : undefined}
        transition={{ type: 'spring', stiffness: 260, damping: 24, mass: 0.6 }}
        className={`relative preserve-3d overflow-hidden group transition-shadow duration-300 ${
          hovering ? 'shadow-card-hover' : ''
        } ${className}`}
      >
        {children}
        {canHover && (
          <>
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
              style={{
                opacity: hovering ? 1 : 0,
                background: spotlightBg,
              }}
            />
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 rounded-[inherit] p-[1px] transition-opacity duration-300"
              style={{
                opacity: hovering ? 1 : 0,
                background: borderSheen,
                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                WebkitMaskComposite: 'xor',
                maskComposite: 'exclude',
              }}
            />
          </>
        )}
      </motion.div>
    </div>
  );
};
