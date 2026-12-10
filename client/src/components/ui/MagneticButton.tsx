import { useRef, useState, type ReactNode, type MouseEvent } from 'react';
import { motion, type HTMLMotionProps, type MotionStyle } from 'framer-motion';

interface MagneticButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost' | 'sage' | 'crimson';
  size?: 'sm' | 'md' | 'lg';
  magneticStrength?: number;
}

const variantStyles: Record<NonNullable<MagneticButtonProps['variant']>, MotionStyle> = {
  primary: {
    backgroundColor: 'var(--accent-coral)',
    color: '#FFFFFF',
    border: '1px solid transparent',
    boxShadow: '0 6px 18px -4px rgba(232, 122, 93, 0.42)',
  },
  secondary: {
    backgroundColor: 'var(--bg-surface-alt)',
    color: 'var(--ink-primary)',
    border: '1px solid var(--border-subtle)',
    boxShadow: '0 2px 8px -2px rgba(35, 31, 32, 0.06)',
  },
  ghost: {
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    color: 'var(--ink-primary)',
    border: '1px solid var(--border-subtle)',
    backdropFilter: 'blur(8px)',
  },
  sage: {
    backgroundColor: 'var(--accent-sage)',
    color: '#FFFFFF',
    border: '1px solid transparent',
    boxShadow: '0 6px 18px -4px rgba(91, 140, 122, 0.35)',
  },
  crimson: {
    backgroundColor: 'var(--accent-crimson)',
    color: '#FFFFFF',
    border: '1px solid transparent',
    boxShadow: '0 6px 18px -4px rgba(214, 69, 69, 0.35)',
  },
};

const sizeStyles: Record<NonNullable<MagneticButtonProps['size']>, MotionStyle> = {
  sm: { padding: '7px 13px', fontSize: '0.82rem', borderRadius: '12px' },
  md: { padding: '10px 18px', fontSize: '0.9rem', borderRadius: '14px' },
  lg: { padding: '12px 22px', fontSize: '0.96rem', borderRadius: '16px' },
};

export function MagneticButton({
  children,
  variant = 'primary',
  size = 'md',
  magneticStrength = 0.22,
  style,
  onMouseMove,
  onMouseLeave,
  ...rest
}: MagneticButtonProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (ref.current && !rest.disabled) {
      const rect = ref.current.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * magneticStrength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * magneticStrength;
      setOffset({ x: dx, y: dy });
    }
    onMouseMove?.(e);
  };

  const handleLeave = (e: MouseEvent<HTMLButtonElement>) => {
    setOffset({ x: 0, y: 0 });
    onMouseLeave?.(e);
  };

  return (
    <motion.button
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      animate={{ x: offset.x, y: offset.y }}
      whileHover={rest.disabled ? undefined : { y: -2, filter: 'brightness(1.04)' }}
      whileTap={rest.disabled ? undefined : { scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
        fontWeight: 600,
        cursor: rest.disabled ? 'not-allowed' : 'pointer',
        opacity: rest.disabled ? 0.55 : 1,
        userSelect: 'none',
        ...variantStyles[variant],
        ...sizeStyles[size],
        ...style,
      }}
      {...rest}
    >
      {children}
    </motion.button>
  );
}
