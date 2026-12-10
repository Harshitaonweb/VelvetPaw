import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { DeckPageMeta } from '../../types';

interface PawNavDockProps {
  pages: DeckPageMeta[];
  activePage: number;
  onSelectPage: (index: number) => void;
}

export function PawNavDock({ pages, activePage, onSelectPage }: PawNavDockProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  return (
    <nav
      aria-label="Card deck navigation"
      className="paw-nav-dock no-print"
      style={{
        position: 'fixed',
        zIndex: 50,
      }}
    >
      <style>{`
        .paw-nav-dock {
          right: 18px;
          top: 50%;
          transform: translateY(-50%);
        }
        .paw-nav-pill {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          padding: 14px 10px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.84);
          border: 1px solid var(--border-subtle);
          box-shadow: var(--shadow-card);
          backdrop-filter: blur(12px);
        }
        .paw-dock-tooltip {
          right: calc(100% + 12px);
          top: 50%;
          transform: translateY(-50%);
        }
        @media (max-width: 900px) {
          .paw-nav-dock {
            right: auto;
            top: auto;
            bottom: 14px;
            left: 50%;
            transform: translateX(-50%);
          }
          .paw-nav-pill {
            flex-direction: row;
            gap: 14px;
            padding: 10px 18px;
          }
          .paw-dock-tooltip {
            right: auto;
            left: 50%;
            top: auto;
            bottom: calc(100% + 12px);
            transform: translateX(-50%);
          }
        }
      `}</style>

      <div className="paw-nav-pill">
        {pages.map((page, idx) => {
          const active = activePage === idx;
          return (
            <div
              key={page.id}
              style={{ position: 'relative', display: 'flex', alignItems: 'center' }}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <AnimatePresence>
                {hoveredIdx === idx && (
                  <motion.div
                    initial={{ opacity: 0, x: 8, scale: 0.92 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 6, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 28 }}
                    className="paw-dock-tooltip"
                    style={{
                      position: 'absolute',
                      whiteSpace: 'nowrap',
                      backgroundColor: 'var(--ink-primary)',
                      color: '#FAF6F0',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      padding: '6px 11px',
                      borderRadius: '10px',
                      pointerEvents: 'none',
                      boxShadow: '0 8px 20px rgba(35,31,32,0.18)',
                    }}
                  >
                    <span style={{ opacity: 0.65, marginRight: 6 }} className="font-mono-num">
                      0{idx + 1}
                    </span>
                    {page.label}
                  </motion.div>
                )}
              </AnimatePresence>

              <motion.button
                type="button"
                aria-label={`Jump to ${page.label}`}
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelectPage(idx)}
                whileHover={{ scale: 1.25 }}
                whileTap={{ scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                style={{
                  position: 'relative',
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  border: 'none',
                  background: active ? 'var(--accent-coral-soft)' : 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                }}
              >
                {/* Mini Paw-Pad SVG Dot */}
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 32 32"
                  fill="none"
                  aria-hidden="true"
                >
                  <ellipse
                    cx="16"
                    cy="21"
                    rx="6.8"
                    ry="5.2"
                    fill={active ? '#E87A5D' : '#B7ACA3'}
                  />
                  <circle cx="8.5" cy="12.5" r="2.5" fill={active ? '#E87A5D' : '#B7ACA3'} />
                  <circle cx="13.5" cy="9" r="2.5" fill={active ? '#E87A5D' : '#B7ACA3'} />
                  <circle cx="18.5" cy="9" r="2.5" fill={active ? '#E87A5D' : '#B7ACA3'} />
                  <circle cx="23.5" cy="12.5" r="2.5" fill={active ? '#E87A5D' : '#B7ACA3'} />
                </svg>

                {active && (
                  <motion.span
                    layoutId="pawDockActiveRing"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '50%',
                      border: '2px solid var(--accent-coral)',
                      pointerEvents: 'none',
                    }}
                  />
                )}
              </motion.button>
            </div>
          );
        })}
      </div>
    </nav>
  );
}
