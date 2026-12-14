import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export type PointerEffectMode = 'disabled' | 'tablet' | 'desktop';

const TEXT_INPUT_SELECTOR =
  'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"], [data-native-cursor="true"]';
const BUTTON_SELECTOR =
  'button, [role="button"], input[type="submit"], input[type="button"], input[type="reset"]';
const LINK_SELECTOR =
  'a[href], [role="link"], label[for], [data-cursor="pointer"], input[type="checkbox"], input[type="radio"]';
const DARK_SURFACE_SELECTOR =
  '[data-cursor-surface="dark"], .bg-aubergine, .bg-aubergine-deep';

function usePointerExperienceMode(): PointerEffectMode {
  const prefersReduced = useReducedMotion();
  const [mode, setMode] = useState<PointerEffectMode>('disabled');

  useEffect(() => {
    if (prefersReduced || typeof window === 'undefined') {
      setMode('disabled');
      return;
    }

    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const fineQuery = window.matchMedia('(pointer: fine)');

    const updateMode = () => {
      if (coarseQuery.matches || !fineQuery.matches || window.innerWidth < 768) {
        setMode('disabled');
      } else if (window.innerWidth < 1024) {
        setMode('tablet');
      } else {
        setMode('desktop');
      }
    };

    updateMode();
    coarseQuery.addEventListener?.('change', updateMode);
    fineQuery.addEventListener?.('change', updateMode);
    window.addEventListener('resize', updateMode);
    return () => {
      coarseQuery.removeEventListener?.('change', updateMode);
      fineQuery.removeEventListener?.('change', updateMode);
      window.removeEventListener('resize', updateMode);
    };
  }, [prefersReduced]);

  return mode;
}

interface AmbientMouseGlowProps {
  variant?: 'public' | 'workspace' | 'auth';
}

export const AmbientMouseGlow: React.FC<AmbientMouseGlowProps> = ({ variant = 'public' }) => {
  const mode = usePointerExperienceMode();
  const rootRef = useRef<HTMLDivElement>(null);
  const ringPosRef = useRef<HTMLDivElement>(null);
  const pointerPosRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    if (mode !== 'desktop') {
      html.classList.remove('wellora-cursor-active');
      html.removeAttribute('data-wellora-native');
    } else {
      html.classList.add('wellora-cursor-active');
    }

    if (mode === 'disabled') {
      return () => {
        html.classList.remove('wellora-cursor-active');
        html.removeAttribute('data-wellora-native');
      };
    }

    const ringRadius = mode === 'tablet' ? 56 : 60; // 112px tablet, 120px desktop
    let targetX = -300;
    let targetY = -300;
    let ringX = -300;
    let ringY = -300;
    let pointerX = -300;
    let pointerY = -300;
    let isVisible = false;
    let isPressed = false;
    let rafId: number | null = null;
    let lastTime = performance.now();

    const setRootAttr = (key: string, value: string) => {
      const el = rootRef.current;
      if (el && el.getAttribute(key) !== value) {
        el.setAttribute(key, value);
      }
    };

    const syncInteractiveState = (target: EventTarget | null) => {
      const el = target instanceof Element ? target : null;
      const selection = window.getSelection();
      const hasRangeSelection = Boolean(selection && !selection.isCollapsed && selection.toString().length > 0);

      if (!el) {
        setRootAttr('data-state', 'default');
        setRootAttr('data-surface', 'light');
        html.removeAttribute('data-wellora-native');
        return;
      }

      const isNativeField = Boolean(el.closest(TEXT_INPUT_SELECTOR));
      const isButton = Boolean(el.closest(BUTTON_SELECTOR));
      const isLink = !isButton && Boolean(el.closest(LINK_SELECTOR));
      const isDarkSurface = Boolean(el.closest(DARK_SURFACE_SELECTOR));

      setRootAttr('data-surface', isDarkSurface ? 'dark' : 'light');

      if (isNativeField || (hasRangeSelection && !isButton && !isLink)) {
        setRootAttr('data-state', 'native');
        html.setAttribute('data-wellora-native', 'true');
      } else if (isButton) {
        setRootAttr('data-state', isPressed ? 'press' : 'button');
        html.removeAttribute('data-wellora-native');
      } else if (isLink) {
        setRootAttr('data-state', isPressed ? 'press' : 'link');
        html.removeAttribute('data-wellora-native');
      } else {
        setRootAttr('data-state', isPressed ? 'press' : 'default');
        html.removeAttribute('data-wellora-native');
      }
    };

    const step = (now: number) => {
      const dt = Math.min(34, Math.max(4, now - lastTime));
      lastTime = now;

      const ringEase = 1 - Math.pow(1 - 0.24, dt / 16.67);
      const pointerEase = 1 - Math.pow(1 - 0.82, dt / 16.67);

      ringX += (targetX - ringX) * ringEase;
      ringY += (targetY - ringY) * ringEase;
      pointerX += (targetX - pointerX) * pointerEase;
      pointerY += (targetY - pointerY) * pointerEase;

      if (ringPosRef.current) {
        ringPosRef.current.style.transform = `translate3d(${(ringX - ringRadius).toFixed(2)}px, ${(ringY - ringRadius).toFixed(2)}px, 0)`;
      }
      if (pointerPosRef.current && mode === 'desktop') {
        pointerPosRef.current.style.transform = `translate3d(${(pointerX - 2.5).toFixed(2)}px, ${(pointerY - 2.5).toFixed(2)}px, 0)`;
      }

      const ringDelta = Math.abs(targetX - ringX) + Math.abs(targetY - ringY);
      const pointerDelta = Math.abs(targetX - pointerX) + Math.abs(targetY - pointerY);

      if (isVisible && (ringDelta > 0.08 || pointerDelta > 0.08)) {
        rafId = window.requestAnimationFrame(step);
      } else {
        // Snap cleanly to final sub-pixel resting position
        ringX = targetX;
        ringY = targetY;
        pointerX = targetX;
        pointerY = targetY;
        if (ringPosRef.current) {
          ringPosRef.current.style.transform = `translate3d(${(ringX - ringRadius).toFixed(2)}px, ${(ringY - ringRadius).toFixed(2)}px, 0)`;
        }
        if (pointerPosRef.current && mode === 'desktop') {
          pointerPosRef.current.style.transform = `translate3d(${(pointerX - 2.5).toFixed(2)}px, ${(pointerY - 2.5).toFixed(2)}px, 0)`;
        }
        rafId = null;
      }
    };

    const ensureLoop = () => {
      if (rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(step);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;

      if (!isVisible) {
        ringX = e.clientX;
        ringY = e.clientY;
        pointerX = e.clientX;
        pointerY = e.clientY;
        isVisible = true;
        setRootAttr('data-visible', 'true');
      }

      targetX = e.clientX;
      targetY = e.clientY;
      syncInteractiveState(e.target);
      ensureLoop();
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isPressed = true;
      syncInteractiveState(e.target);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isPressed = false;
      syncInteractiveState(e.target);
    };

    const handleSelectionChange = () => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().length > 0) {
        setRootAttr('data-state', 'native');
        html.setAttribute('data-wellora-native', 'true');
      }
    };

    const handleLeave = () => {
      isVisible = false;
      isPressed = false;
      setRootAttr('data-visible', 'false');
      html.removeAttribute('data-wellora-native');
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('selectionchange', handleSelectionChange);
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('blur', handleLeave);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('selectionchange', handleSelectionChange);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('blur', handleLeave);
      html.classList.remove('wellora-cursor-active');
      html.removeAttribute('data-wellora-native');
    };
  }, [mode]);

  if (mode === 'disabled') return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-wellora-cursor-layer="true"
      data-mode={mode}
      data-variant={variant}
      data-visible="false"
      data-state="default"
      data-surface="light"
      className="wellora-cursor-layer pointer-events-none fixed inset-0 z-[9999] overflow-hidden select-none"
    >
      {/* Single synchronized circular lighting ring (120px desktop / 112px tablet) */}
      <div ref={ringPosRef} className="wellora-cursor-ring-track">
        <div
          data-wellora-lighting-ring="true"
          className="wellora-cursor-ring"
        />
      </div>

      {/* Compact WELLORA-branded pointer (desktop fine pointer only) */}
      {mode === 'desktop' && (
        <div
          ref={pointerPosRef}
          data-wellora-cursor="true"
          className="wellora-cursor-pointer-track"
        >
          <div className="wellora-cursor-pointer">
            <svg
              width="26"
              height="26"
              viewBox="0 0 26 26"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="overflow-visible drop-shadow-[0_2px_6px_rgba(58,15,52,0.22)]"
            >
              {/* Primary geometric pointer aligned with hotspot at (2.5, 2.5) */}
              <path
                d="M2.5 2.5L15.4 10.9L9.8 12.2L7.3 17.6L2.5 2.5Z"
                fill="#3A0F34"
                stroke="#FFFFFF"
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              {/* Precision Marigold tip accent */}
              <circle cx="4.8" cy="5.4" r="1.15" fill="#EAAA00" />

              {/* Miniature WELLORA brand emblem docked beside pointer tail */}
              <g transform="translate(13.5, 13)">
                <circle
                  cx="5"
                  cy="5"
                  r="4.7"
                  fill="#3A0F34"
                  stroke="#EAAA00"
                  strokeWidth="0.9"
                />
                <circle cx="5" cy="2.9" r="0.95" fill="#EAAA00" />
                <path
                  d="M2.2 4.4C2.2 4.4 4.2 4.8 4.8 7.5C3.0 7.2 2.2 5.9 2.2 4.4Z"
                  fill="#E6E0F0"
                />
                <path
                  d="M7.8 4.4C7.8 4.4 5.8 4.8 5.2 7.5C7.0 7.2 7.8 5.9 7.8 4.4Z"
                  fill="#E6E0F0"
                />
              </g>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
};

interface SpotlightSectionProps {
  children: React.ReactNode;
  tone?: 'dark' | 'light' | 'lavender';
  showGridReveal?: boolean;
  className?: string;
}

export const SpotlightSection: React.FC<SpotlightSectionProps> = ({
  children,
  tone = 'dark',
  className = '',
}) => {
  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Static ambient corner accents (no duplicate cursor spotlight) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-28 -right-24 h-72 w-72 rounded-full blur-3xl ${
          tone === 'dark'
            ? 'bg-marigold/10'
            : tone === 'lavender'
            ? 'bg-marigold/12'
            : 'bg-lavender/50'
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-28 -left-24 h-72 w-72 rounded-full blur-3xl ${
          tone === 'dark' ? 'bg-lavender/10' : 'bg-aubergine/[0.04]'
        }`}
      />

      <div className="relative z-10">{children}</div>
    </div>
  );
};
