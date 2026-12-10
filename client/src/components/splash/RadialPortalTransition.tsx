import { motion } from 'framer-motion';

interface RadialPortalTransitionProps {
  origin: { x: number; y: number } | null;
  active: boolean;
}

export function RadialPortalTransition({ origin, active }: RadialPortalTransitionProps) {
  if (!active || !origin) return null;

  return (
    <motion.div
      initial={{
        clipPath: `circle(0px at ${origin.x}px ${origin.y}px)`,
        opacity: 0.92,
      }}
      animate={{
        clipPath: `circle(160vmax at ${origin.x}px ${origin.y}px)`,
        opacity: 1,
      }}
      transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999,
        background: 'radial-gradient(circle at center, #FFFFFF 0%, #FAF6F0 60%, #F3ECE1 100%)',
        pointerEvents: 'none',
      }}
    />
  );
}
