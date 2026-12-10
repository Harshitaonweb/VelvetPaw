import { useState } from 'react';
import { motion } from 'framer-motion';
import { InteractivePawSvg } from './InteractivePawSvg';
import { RadialPortalTransition } from './RadialPortalTransition';

interface PawSplashGateProps {
  onUnlock: () => void;
}

const AMBIENT_MOTES = [
  { id: 1, top: '16%', left: '22%', size: 8, dur: '6.5s', delay: '0s', type: 'dot' },
  { id: 2, top: '24%', left: '76%', size: 10, dur: '8.2s', delay: '1.1s', type: 'dot' },
  { id: 3, top: '72%', left: '18%', size: 7, dur: '7.4s', delay: '0.6s', type: 'dot' },
  { id: 4, top: '78%', left: '80%', size: 9, dur: '9.0s', delay: '1.8s', type: 'dot' },
  { id: 5, top: '34%', left: '14%', size: 22, dur: '8.8s', delay: '0.4s', type: 'whisker' },
  { id: 6, top: '64%', left: '84%', size: 24, dur: '7.9s', delay: '1.4s', type: 'whisker' },
  { id: 7, top: '18%', left: '54%', size: 6, dur: '6.2s', delay: '2.2s', type: 'dot' },
  { id: 8, top: '83%', left: '46%', size: 7, dur: '7.1s', delay: '0.9s', type: 'dot' },
];

export function PawSplashGate({ onUnlock }: PawSplashGateProps) {
  const [unlocking, setUnlocking] = useState(false);
  const [portalOrigin, setPortalOrigin] = useState<{ x: number; y: number } | null>(null);

  const handleActivate = (origin: { x: number; y: number }) => {
    setPortalOrigin(origin);
    setUnlocking(true);
    window.setTimeout(() => {
      onUnlock();
    }, 520);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      style={{
        position: 'fixed',
        inset: 0,
        height: '100dvh',
        width: '100%',
        overflow: 'hidden',
        backgroundColor: 'var(--bg-canvas)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 900,
      }}
    >
      {/* Subtle warm radial glow behind the paw */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          width: 440,
          height: 440,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(232,122,93,0.12) 0%, rgba(250,246,240,0) 70%)',
          pointerEvents: 'none',
        }}
      />

      {/* Ambient floating dust & whisker motes */}
      {AMBIENT_MOTES.map((mote) => (
        <div
          key={mote.id}
          aria-hidden="true"
          className="ambient-mote"
          style={
            {
              position: 'absolute',
              top: mote.top,
              left: mote.left,
              pointerEvents: 'none',
              '--mote-dur': mote.dur,
              '--mote-delay': mote.delay,
            } as React.CSSProperties
          }
        >
          {mote.type === 'dot' ? (
            <div
              style={{
                width: mote.size,
                height: mote.size,
                borderRadius: '50%',
                backgroundColor: mote.id % 2 === 0 ? 'rgba(232, 122, 93, 0.25)' : 'rgba(91, 140, 122, 0.24)',
              }}
            />
          ) : (
            <svg width={mote.size} height="10" viewBox="0 0 28 10" fill="none">
              <path
                d="M2 8 Q14 2 26 6"
                stroke="rgba(107, 98, 91, 0.28)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          )}
        </div>
      ))}

      {/* Centered Sculptural Interactive Cat Paw */}
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <InteractivePawSvg onActivate={handleActivate} isUnlocking={unlocking} />

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: unlocking ? 0 : 0.85, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          style={{
            marginTop: 18,
            fontSize: '0.92rem',
            letterSpacing: '0.02em',
            color: 'var(--ink-secondary)',
            fontWeight: 500,
            userSelect: 'none',
          }}
        >
          Tap the paw to open care log
        </motion.p>
      </div>

      <RadialPortalTransition origin={portalOrigin} active={unlocking} />
    </motion.div>
  );
}
