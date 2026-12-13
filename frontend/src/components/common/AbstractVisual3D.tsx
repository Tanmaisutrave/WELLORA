import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { WelloraLogo } from './WelloraLogo';

interface AbstractVisual3DProps {
  variant?: 'hero' | 'orbital' | 'ribbon' | 'prism' | 'constellation';
  className?: string;
}

/**
 * Interactive abstract 3D editorial compositions built with layered CSS 3D geometry,
 * realistic depth spheres, and pointer-driven spring parallax.
 * Respects reduced-motion and simplifies automatically on touch viewports.
 */
export const AbstractVisual3D: React.FC<AbstractVisual3DProps> = ({
  variant = 'hero',
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [canParallax, setCanParallax] = useState(false);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const smoothX = useSpring(rawX, { stiffness: 120, damping: 20, mass: 0.5 });
  const smoothY = useSpring(rawY, { stiffness: 120, damping: 20, mass: 0.5 });

  // Layered depth transforms
  const tiltY = useTransform(smoothX, [-1, 1], [-10, 10]);
  const tiltX = useTransform(smoothY, [-1, 1], [10, -10]);
  const layerFrontX = useTransform(smoothX, [-1, 1], [-14, 14]);
  const layerFrontY = useTransform(smoothY, [-1, 1], [-14, 14]);
  const layerBackX = useTransform(smoothX, [-1, 1], [10, -10]);
  const layerBackY = useTransform(smoothY, [-1, 1], [10, -10]);
  const sphereX = useTransform(smoothX, [-1, 1], [-20, 20]);
  const sphereY = useTransform(smoothY, [-1, 1], [-18, 18]);

  useEffect(() => {
    if (prefersReduced) {
      setCanParallax(false);
      return;
    }
    const mq = window.matchMedia('(pointer: coarse)');
    const update = () => setCanParallax(!mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, [prefersReduced]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canParallax || e.pointerType === 'touch' || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    rawX.set(nx);
    rawY.set(ny);
  };

  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  if (variant === 'orbital') {
    return (
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative w-full h-64 sm:h-72 flex items-center justify-center select-none perspective-1200 ${className}`}
        aria-hidden="true"
      >
        <div className="absolute w-60 h-60 rounded-full bg-lavender/75 blur-2xl" />
        <div className="absolute w-36 h-36 -translate-x-14 translate-y-10 rounded-full bg-marigold/20 blur-xl" />

        {/* Interactive tilted gyroscope */}
        <motion.div
          style={canParallax ? { rotateX: tiltX, rotateY: tiltY } : undefined}
          className="relative w-56 h-56 flex items-center justify-center preserve-3d"
        >
          <motion.div
            animate={prefersReduced ? undefined : { rotate: 360 }}
            transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
            className="relative w-52 h-52 rounded-full border border-aubergine/20 flex items-center justify-center shadow-inner"
          >
            <div
              className="absolute -top-2.5 w-5 h-5 rounded-full shadow-marigold"
              style={{ background: 'radial-gradient(circle at 32% 30%, #FFF9E6, #EAAA00 62%, #9D6900 100%)' }}
            />
            <div
              className="absolute -bottom-2 w-3.5 h-3.5 rounded-full"
              style={{ background: 'radial-gradient(circle at 32% 30%, #9B5B91, #3A0F34 80%)' }}
            />
          </motion.div>

          <motion.div
            animate={prefersReduced ? undefined : { rotate: -360 }}
            transition={{ duration: 24, repeat: Infinity, ease: 'linear' }}
            className="absolute w-36 h-36 rounded-full border border-dashed border-mocha/35 flex items-center justify-center"
          >
            <div
              className="absolute right-1 top-3.5 w-3.5 h-3.5 rounded-full border border-white shadow-sm"
              style={{ background: 'radial-gradient(circle at 35% 30%, #FFFFFF, #D5CBE6 75%, #9B5B91 100%)' }}
            />
          </motion.div>

          <motion.div
            style={canParallax ? { x: layerFrontX, y: layerFrontY } : undefined}
            animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute w-24 h-24 rounded-3xl bg-gradient-to-br from-aubergine-500 via-aubergine to-aubergine-900 shadow-3d flex items-center justify-center border border-white/20"
          >
            <WelloraLogo size={42} variant="brand" />
          </motion.div>
        </motion.div>
      </div>
    );
  }

  if (variant === 'ribbon') {
    return (
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative w-full h-56 sm:h-64 overflow-hidden rounded-2xl bg-gradient-to-br from-lavender-light via-lavender to-ice-silver/60 border border-ice-silver shadow-card ${className}`}
        aria-hidden="true"
      >
        <motion.svg
          viewBox="0 0 600 280"
          className="w-full h-full"
          preserveAspectRatio="xMidYMid slice"
          style={canParallax ? { x: layerBackX, y: layerBackY, scale: 1.04 } : undefined}
        >
          <defs>
            <linearGradient id="welloraRibbonA" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3A0F34" stopOpacity="0.92" />
              <stop offset="55%" stopColor="#6F4E37" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#EAAA00" stopOpacity="0.7" />
            </linearGradient>
            <linearGradient id="welloraRibbonB" x1="100%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E6E0F0" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#DDE3E8" stopOpacity="0.6" />
            </linearGradient>
            <radialGradient id="welloraSphereGold" cx="35%" cy="30%" r="65%">
              <stop offset="0%" stopColor="#FFF9E6" />
              <stop offset="55%" stopColor="#EAAA00" />
              <stop offset="100%" stopColor="#9D6900" />
            </radialGradient>
          </defs>
          <path
            d="M-40,220 C120,120 220,260 360,150 C470,65 550,120 640,40 L640,280 L-40,280 Z"
            fill="url(#welloraRibbonB)"
          />
          <path
            d="M-30,190 C130,90 250,230 390,115 C490,35 560,95 630,15"
            fill="none"
            stroke="url(#welloraRibbonA)"
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.9"
          />
          <circle cx="465" cy="86" r="24" fill="url(#welloraSphereGold)" opacity="0.95" />
          <circle cx="155" cy="148" r="14" fill="#3A0F34" opacity="0.25" />
        </motion.svg>
      </div>
    );
  }

  if (variant === 'prism') {
    return (
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative w-full h-56 flex items-center justify-center select-none perspective-1200 ${className}`}
        aria-hidden="true"
      >
        <motion.div
          style={canParallax ? { rotateX: tiltX, rotateY: tiltY } : undefined}
          className="relative w-56 h-44 preserve-3d"
        >
          {/* Floating specular sphere */}
          <motion.div
            style={canParallax ? { x: sphereX, y: sphereY } : undefined}
            className="absolute -top-3 right-0 w-9 h-9 rounded-full shadow-marigold z-20"
            animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
            transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div
              className="w-full h-full rounded-full"
              style={{ background: 'radial-gradient(circle at 32% 28%, #FFF9E6, #EAAA00 60%, #9D6900 100%)' }}
            />
          </motion.div>

          <motion.div
            animate={prefersReduced ? undefined : { y: [0, -5, 0], rotate: [-4, -2, -4] }}
            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-x-6 top-2 h-36 rounded-2xl bg-gradient-to-br from-aubergine to-aubergine-900 shadow-3d border border-white/15 transform -rotate-3"
          />
          <motion.div
            style={canParallax ? { x: layerFrontX, y: layerFrontY } : undefined}
            animate={prefersReduced ? undefined : { y: [0, 5, 0], rotate: [3, 5, 3] }}
            transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute inset-x-3 top-6 h-34 rounded-2xl bg-white/95 backdrop-blur-md shadow-card-hover border border-ice-silver p-5 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-ui font-semibold text-aubergine">
                <span className="w-2 h-2 rounded-full bg-marigold" />
                Confidential Care
              </span>
              <div className="w-7 h-7 rounded-lg bg-aubergine flex items-center justify-center">
                <WelloraLogo size={16} variant="brand" />
              </div>
            </div>
            <div className="space-y-2 mt-4">
              <div className="h-2 rounded-full bg-lavender w-4/5" />
              <div className="h-2 rounded-full bg-ice-silver w-3/5" />
            </div>
            <div className="flex items-center gap-2 mt-4">
              <span className="px-2.5 py-1 rounded-full bg-marigold-100 text-marigold-800 text-[10px] font-ui font-bold">
                24×7 Support
              </span>
              <span className="px-2.5 py-1 rounded-full bg-lavender text-aubergine text-[10px] font-ui font-semibold">
                Student First
              </span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    );
  }

  if (variant === 'constellation') {
    return (
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className={`relative w-full h-52 flex items-center justify-center select-none perspective-1200 ${className}`}
        aria-hidden="true"
      >
        <div className="absolute w-44 h-44 rounded-full bg-lavender/80 blur-2xl" />
        <motion.div
          style={canParallax ? { rotateX: tiltX, rotateY: tiltY } : undefined}
          className="relative w-64 h-44 preserve-3d flex items-center justify-center"
        >
          {/* Floating sculpted card layers */}
          <motion.div
            style={canParallax ? { x: layerBackX, y: layerBackY } : undefined}
            className="absolute left-3 top-4 w-44 h-28 rounded-2xl bg-gradient-to-br from-aubergine to-aubergine-800 border border-white/15 shadow-3d p-4 text-white flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-ui uppercase tracking-widest text-marigold font-bold">
                Wellbeing Desk
              </span>
              <span className="w-2 h-2 rounded-full bg-success" />
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-24 rounded-full bg-white/30" />
              <div className="h-1.5 w-16 rounded-full bg-marigold/70" />
            </div>
          </motion.div>

          <motion.div
            style={canParallax ? { x: layerFrontX, y: layerFrontY } : undefined}
            className="absolute right-2 bottom-2 w-44 h-24 rounded-2xl bg-white/95 border border-ice-silver shadow-card-hover p-4 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-lavender text-aubergine flex items-center justify-center flex-shrink-0">
              <WelloraLogo size={20} variant="current" />
            </div>
            <div>
              <p className="text-xs font-ui font-bold text-aubergine">Campus Support</p>
              <p className="text-[11px] text-secondary-text">1–2 working days</p>
            </div>
          </motion.div>

          <motion.div
            style={canParallax ? { x: sphereX, y: sphereY } : undefined}
            className="absolute top-1 right-10 w-6 h-6 rounded-full shadow-marigold"
          >
            <div
              className="w-full h-full rounded-full"
              style={{ background: 'radial-gradient(circle at 30% 30%, #FFF9E6, #EAAA00 65%, #9D6900 100%)' }}
            />
          </motion.div>
        </motion.div>
      </div>
    );
  }

  // Default: 'hero' — Interactive 3D Campus Wellness Companion composition
  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`relative w-full min-h-[360px] sm:min-h-[420px] flex items-center justify-center select-none perspective-1200 ${className}`}
      aria-hidden="true"
    >
      {/* Layered soft 3D backdrop spheres */}
      <motion.div
        style={canParallax ? { x: layerBackX, y: layerBackY } : undefined}
        className="absolute -top-6 right-4 w-56 h-56 rounded-full bg-marigold/20 blur-3xl"
      />
      <motion.div
        style={canParallax ? { x: layerFrontX, y: layerFrontY } : undefined}
        className="absolute bottom-0 left-2 w-64 h-64 rounded-full bg-lavender/20 blur-3xl"
      />

      {/* Interactive 3D Floating Specular Geometric Spheres */}
      <motion.div
        style={canParallax ? { x: sphereX, y: sphereY } : undefined}
        animate={prefersReduced ? undefined : { y: [0, -10, 0] }}
        transition={{ duration: 5.6, repeat: Infinity, ease: 'easeInOut' }}
        className="hidden sm:block absolute top-6 left-2 w-10 h-10 rounded-full shadow-marigold z-20"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background: 'radial-gradient(circle at 32% 28%, #FFF9E6 0%, #EAAA00 58%, #9D6900 100%)',
          }}
        />
      </motion.div>

      <motion.div
        style={canParallax ? { x: layerBackX, y: layerBackY } : undefined}
        animate={prefersReduced ? undefined : { y: [0, 8, 0] }}
        transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut', delay: 0.6 }}
        className="hidden sm:block absolute bottom-10 right-0 w-14 h-14 rounded-full shadow-3d border border-white/20 z-0"
      >
        <div
          className="w-full h-full rounded-full"
          style={{
            background: 'radial-gradient(circle at 30% 30%, #F5F2FA 0%, #BC8FB5 52%, #3A0F34 100%)',
          }}
        />
      </motion.div>

      {/* Subtle rotating orbital ring behind hero slab */}
      <motion.div
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={{ duration: 52, repeat: Infinity, ease: 'linear' }}
        className="hidden sm:block absolute w-[360px] h-[360px] rounded-full border border-white/10 pointer-events-none"
      >
        <span className="absolute -top-1.5 left-1/2 w-3 h-3 rounded-full bg-marigold/80 shadow-marigold" />
      </motion.div>

      {/* Main 3D tilted companion frame */}
      <motion.div
        style={canParallax ? { rotateX: tiltX, rotateY: tiltY } : undefined}
        animate={prefersReduced ? undefined : { y: [0, -7, 0] }}
        transition={{ duration: 6.5, repeat: Infinity, ease: 'easeInOut' }}
        className="relative w-full max-w-[430px] preserve-3d"
      >
        <div className="relative rounded-3xl bg-gradient-to-br from-aubergine-700/95 via-aubergine-900 to-aubergine-950 p-5 sm:p-6 border border-white/20 shadow-3d overflow-hidden">
          {/* Specular top edge highlight */}
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-marigold/60 to-transparent" />

          {/* Top bezel bar */}
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-marigold/90" />
              <span className="w-2.5 h-2.5 rounded-full bg-lavender/50" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
            </div>
            <span className="text-[10px] font-ui font-semibold uppercase tracking-widest text-lavender/80">
              WELLORA Companion
            </span>
          </div>

          {/* Inner sculptural surface */}
          <div className="rounded-2xl bg-gradient-to-br from-aubergine-800/85 to-aubergine-950/95 border border-white/12 p-6 flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute inset-x-0 -top-10 h-28 bg-gradient-to-b from-marigold/15 to-transparent pointer-events-none" />

            <motion.div
              style={canParallax ? { x: layerFrontX, y: layerFrontY } : undefined}
              className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-sm border border-white/20 flex items-center justify-center mb-4 shadow-lg"
            >
              <WelloraLogo size={36} variant="brand" />
            </motion.div>

            <p className="font-heading text-2xl font-bold text-white tracking-tight">WELLORA</p>
            <p className="text-xs font-ui text-lavender/80 mt-1">
              Student Mental Health &amp; Wellness
            </p>

            {/* Animated calm pulse wave bars */}
            <div className="w-full grid grid-cols-3 gap-2.5 mt-6">
              {[
                { label: 'Calm', barColor: 'bg-marigold', width: 'w-8' },
                { label: 'Focus', barColor: 'bg-lavender', width: 'w-10' },
                { label: 'Balance', barColor: 'bg-marigold-300', width: 'w-7' },
              ].map(pillar => (
                <div key={pillar.label} className="rounded-xl bg-white/8 border border-white/10 p-2.5 text-center">
                  <div className={`${pillar.width} h-1.5 rounded-full ${pillar.barColor} mx-auto mb-1.5`} />
                  <span className="text-[10px] font-ui text-white/75 font-medium">{pillar.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating Depth Card 1: Top-Right 24x7 Care */}
        <motion.div
          style={canParallax ? { x: layerFrontX, y: layerFrontY } : undefined}
          animate={prefersReduced ? undefined : { y: [0, 6, 0] }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
          className="hidden sm:flex items-center gap-3 absolute -top-5 -right-5 bg-white rounded-2xl px-4 py-3 shadow-3d border border-ice-silver"
        >
          <div className="w-9 h-9 rounded-xl bg-marigold-100 flex items-center justify-center">
            <span className="w-3.5 h-3.5 rounded-full bg-marigold shadow-sm" />
          </div>
          <div>
            <p className="text-[11px] font-ui font-bold text-aubergine leading-none">24×7 Access</p>
            <p className="text-[10px] font-ui text-secondary-text mt-1">Accredited Care</p>
          </div>
        </motion.div>

        {/* Floating Depth Card 2: Bottom-Left Confidential */}
        <motion.div
          style={canParallax ? { x: layerBackX, y: layerBackY } : undefined}
          animate={prefersReduced ? undefined : { y: [0, -6, 0] }}
          transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay: 0.8 }}
          className="hidden sm:flex items-center gap-3 absolute -bottom-5 -left-5 bg-lavender-light rounded-2xl px-4 py-3 shadow-3d border border-lavender"
        >
          <div className="flex -space-x-1">
            <span className="w-3.5 h-3.5 rounded-full bg-aubergine border border-white" />
            <span className="w-3.5 h-3.5 rounded-full bg-marigold border border-white" />
            <span className="w-3.5 h-3.5 rounded-full bg-mocha border border-white" />
          </div>
          <div>
            <p className="text-[11px] font-ui font-bold text-aubergine leading-none">Private &amp; Safe</p>
            <p className="text-[10px] font-ui text-secondary-text mt-1">Campus Wellbeing</p>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
};
