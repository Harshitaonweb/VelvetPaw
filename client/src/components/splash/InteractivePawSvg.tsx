import { useRef, useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { soundEngine } from '../../lib/soundEffects';

interface InteractivePawSvgProps {
  onActivate: (origin: { x: number; y: number }) => void;
  isUnlocking: boolean;
}

const toeBeans = [
  { id: 'toe-1', cx: 64, cy: 98, rx: 19, ry: 24, rotate: -24, delay: 0 },
  { id: 'toe-2', cx: 108, cy: 62, rx: 20, ry: 26, rotate: -8, delay: 0.35 },
  { id: 'toe-3', cx: 162, cy: 62, rx: 20, ry: 26, rotate: 8, delay: 0.7 },
  { id: 'toe-4', cx: 206, cy: 98, rx: 19, ry: 24, rotate: 24, delay: 1.05 },
];

export function InteractivePawSvg({ onActivate, isUnlocking }: InteractivePawSvgProps) {
  const containerRef = useRef<HTMLButtonElement>(null);
  const [hovered, setHovered] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const springConfig = { stiffness: 260, damping: 22 };
  const rotateY = useSpring(useTransform(mouseX, [-1, 1], [-14, 14]), springConfig);
  const rotateX = useSpring(useTransform(mouseY, [-1, 1], [14, -14]), springConfig);

  const handleMouseMove = (e: MouseEvent<HTMLButtonElement>) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    setHovered(false);
    mouseX.set(0);
    mouseY.set(0);
  };

  const handleClick = () => {
    if (isUnlocking) return;
    if (containerRef.current) {
      const rect = containerRef.current.getBoundingClientRect();
      onActivate({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
    } else {
      onActivate({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
    }
  };

  return (
    <div style={{ perspective: 900, position: 'relative', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Hover paw-pad ripple rings */}
      {hovered && !isUnlocking && (
        <>
          <motion.div
            initial={{ scale: 0.78, opacity: 0.55 }}
            animate={{ scale: 1.38, opacity: 0 }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              width: 220,
              height: 220,
              borderRadius: '50%',
              border: '2px solid rgba(232, 122, 93, 0.35)',
              pointerEvents: 'none',
            }}
          />
          <motion.div
            initial={{ scale: 0.78, opacity: 0.4 }}
            animate={{ scale: 1.55, opacity: 0 }}
            transition={{ duration: 1.5, delay: 0.55, repeat: Infinity, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              width: 220,
              height: 220,
              borderRadius: '50%',
              border: '1.5px solid rgba(232, 122, 93, 0.24)',
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      <motion.button
        ref={containerRef}
        type="button"
        aria-label="Open VelvetPaw care log"
        onClick={handleClick}
        onMouseEnter={() => {
          setHovered(true);
          soundEngine.playPurrSound();
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX,
          rotateY,
          transformStyle: 'preserve-3d',
          background: 'transparent',
          border: 'none',
          padding: 12,
          cursor: 'pointer',
          position: 'relative',
          borderRadius: '50%',
          outline: 'none',
        }}
        animate={
          isUnlocking
            ? { scale: [1, 0.9, 1.18] }
            : { scale: [1, 1.03, 1] }
        }
        transition={
          isUnlocking
            ? { duration: 0.34, times: [0, 0.38, 1], ease: [0.22, 1, 0.36, 1] }
            : { duration: 3.4, repeat: Infinity, ease: 'easeInOut' }
        }
        whileTap={!isUnlocking ? { scale: 0.9 } : undefined}
      >
        <motion.div
          animate={{
            filter: hovered
              ? 'drop-shadow(0 24px 38px rgba(232, 122, 93, 0.32))'
              : 'drop-shadow(0 16px 28px rgba(35, 31, 32, 0.10))',
          }}
          transition={{ duration: 0.25 }}
        >
          <svg
            width="240"
            height="240"
            viewBox="0 0 270 270"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <radialGradient id="pawFur" cx="45%" cy="38%" r="65%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="68%" stopColor="#F5EBE0" />
                <stop offset="100%" stopColor="#EADACA" />
              </radialGradient>
              <radialGradient id="beanGrad" cx="40%" cy="35%" r="70%">
                <stop offset="0%" stopColor="#F49A81" />
                <stop offset="65%" stopColor="#E87A5D" />
                <stop offset="100%" stopColor="#D46144" />
              </radialGradient>
              <filter id="beanGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
            </defs>

            {/* Sculptural Outer Paw Silhouette */}
            <path
              d="M135 244 C76 244 38 206 38 156 C38 130 48 110 42 94 C36 74 52 54 72 58 C84 60 92 70 96 76 C96 52 108 32 126 32 C132 32 135 35 135 35 C135 35 138 32 144 32 C162 32 174 52 174 76 C178 70 186 60 198 58 C218 54 234 74 228 94 C222 110 232 130 232 156 C232 206 194 244 135 244 Z"
              fill="url(#pawFur)"
              stroke="#E6DDD0"
              strokeWidth="2.5"
            />

            {/* Soft inner contour */}
            <ellipse cx="135" cy="176" rx="76" ry="54" fill="#FAF4EC" opacity="0.55" />

            {/* 4 Toe Beans with individual hover lift & staggered idle pulse */}
            {toeBeans.map((bean, index) => (
              <motion.g
                key={bean.id}
                animate={
                  hovered
                    ? { y: -7 - (index === 1 || index === 2 ? 3 : 0), scale: 1.06 }
                    : {
                        y: 0,
                        scale: [1, 1.045, 1],
                        opacity: [0.92, 1, 0.92],
                      }
                }
                transition={
                  hovered
                    ? { type: 'spring', stiffness: 420, damping: 20, delay: index * 0.03 }
                    : {
                        duration: 2.8,
                        delay: bean.delay,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }
                }
                style={{ originX: `${bean.cx}px`, originY: `${bean.cy}px` }}
              >
                <ellipse
                  cx={bean.cx}
                  cy={bean.cy}
                  rx={bean.rx}
                  ry={bean.ry}
                  transform={`rotate(${bean.rotate} ${bean.cx} ${bean.cy})`}
                  fill="url(#beanGrad)"
                />
                {/* Specular jelly highlight */}
                <ellipse
                  cx={bean.cx - 5}
                  cy={bean.cy - 8}
                  rx={bean.rx * 0.34}
                  ry={bean.ry * 0.24}
                  transform={`rotate(${bean.rotate - 12} ${bean.cx - 5} ${bean.cy - 8})`}
                  fill="#FFFFFF"
                  opacity="0.45"
                />
              </motion.g>
            ))}

            {/* Central Metacarpal Pad (Heart-lobed cushion) */}
            <motion.g
              animate={
                hovered
                  ? { y: -3, scale: 1.04 }
                  : {
                      y: 0,
                      scale: [1, 1.03, 1],
                      opacity: [0.94, 1, 0.94],
                    }
              }
              transition={
                hovered
                  ? { type: 'spring', stiffness: 360, damping: 22 }
                  : { duration: 3.2, delay: 1.3, repeat: Infinity, ease: 'easeInOut' }
              }
              style={{ originX: '135px', originY: '166px' }}
            >
              <path
                d="M135 124 C154 124 166 141 178 158 C190 175 186 202 164 206 C152 208 144 201 135 201 C126 201 118 208 106 206 C84 202 80 175 92 158 C104 141 116 124 135 124 Z"
                fill="url(#beanGrad)"
              />
              {/* Soft highlight on main pad */}
              <ellipse
                cx="121"
                cy="150"
                rx="13"
                ry="7"
                transform="rotate(-24 121 150)"
                fill="#FFFFFF"
                opacity="0.35"
              />
            </motion.g>
          </svg>
        </motion.div>
      </motion.button>
    </div>
  );
}
