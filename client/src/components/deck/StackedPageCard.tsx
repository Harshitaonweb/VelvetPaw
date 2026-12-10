import type { ReactNode } from 'react';
import { motion, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';

interface StackedPageCardProps {
  id: string;
  index: number;
  totalPages: number;
  progress: MotionValue<number>;
  isActive: boolean;
  variant?: 'light' | 'ivory';
  children: ReactNode;
}

export function StackedPageCard({
  id,
  index,
  totalPages,
  progress,
  isActive,
  variant = 'light',
  children,
}: StackedPageCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const step = 1 / Math.max(1, totalPages - 1);
  const focus = index * step;
  const enterStart = Math.max(0, (index - 1) * step);
  const exitEnd = Math.min(1, (index + 1) * step);

  // Incoming slide from bottom edge (100% -> 0%)
  const enterY = useTransform(progress, (v) => {
    if (index === 0) return '0%';
    if (v <= enterStart) return '100%';
    if (v >= focus) return '0%';
    const t = (v - enterStart) / (focus - enterStart);
    return `${(1 - t) * 100}%`;
  });

  // Outgoing depth recession: scale 1 -> 0.93, y 0 -> -24px, brightness 1 -> 0.92
  const exitScale = useTransform(progress, (v) => {
    if (index === totalPages - 1 || v <= focus) return 1;
    if (v >= exitEnd) return 0.93;
    const t = (v - focus) / (exitEnd - focus);
    return 1 - t * 0.07;
  });

  const exitY = useTransform(progress, (v) => {
    if (index === totalPages - 1 || v <= focus) return 0;
    if (v >= exitEnd) return -24;
    const t = (v - focus) / (exitEnd - focus);
    return -24 * t;
  });

  const exitFilter = useTransform(progress, (v) => {
    if (index === totalPages - 1 || v <= focus) return 'brightness(1)';
    if (v >= exitEnd) return 'brightness(0.92)';
    const t = (v - focus) / (exitEnd - focus);
    return `brightness(${(1 - t * 0.08).toFixed(3)})`;
  });

  if (shouldReduceMotion) {
    return (
      <section
        id={id}
        aria-hidden={!isActive}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: index + 1,
          padding: 'inherit',
          display: isActive ? 'flex' : 'none',
          alignItems: 'stretch',
          justifyContent: 'center',
          pointerEvents: isActive ? 'auto' : 'none',
        }}
      >
        <div
          className={`stacked-page-card ${
            variant === 'ivory' ? 'stacked-page-card--ivory' : 'stacked-page-card--light'
          }`}
        >
          {children}
        </div>
      </section>
    );
  }

  return (
    <motion.section
      id={id}
      aria-hidden={!isActive}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: index + 1,
        y: enterY,
        padding: 'inherit',
        display: 'flex',
        alignItems: 'stretch',
        justifyContent: 'center',
        pointerEvents: isActive ? 'auto' : 'none',
      }}
    >
      <motion.div
        className={`stacked-page-card ${
          variant === 'ivory' ? 'stacked-page-card--ivory' : 'stacked-page-card--light'
        }`}
        style={{
          scale: exitScale,
          y: exitY,
          filter: exitFilter,
        }}
      >
        {children}
      </motion.div>
    </motion.section>
  );
}
