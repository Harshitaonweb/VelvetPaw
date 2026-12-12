import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import {
  Plus,
  Scale,
  HeartPulse,
  ShieldCheck,
  PawPrint,
  WifiOff,
  ChevronDown,
  UserPlus,
  Volume2,
  VolumeX,
  BookOpen,
  Sparkles,
  ScanLine,
} from 'lucide-react';
import { useDeckScroll } from '../../hooks/useDeckScroll';
import { soundEngine } from '../../lib/soundEffects';
import type { DeckPageMeta, Pet } from '../../types';
import { StackedPageCard } from './StackedPageCard';
import { PawNavDock } from './PawNavDock';

interface CardDeckContainerProps {
  pages: DeckPageMeta[];
  renderPage: (pageIndex: number, scrollToPage: (index: number) => void) => ReactNode;
  onReturnToGate: () => void;
  onOpenPetHub: () => void;
  onQuickAction: (action: 'weight' | 'health' | 'care' | 'doc' | 'pet') => void;
  isOffline: boolean;
  isSampleMode?: boolean;
  onExitSample?: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  pet: Pet;
  petCount: number;
}

export function CardDeckContainer({
  pages,
  renderPage,
  onReturnToGate,
  onOpenPetHub,
  onQuickAction,
  isOffline,
  isSampleMode = false,
  onExitSample,
  soundEnabled,
  onToggleSound,
  pet,
  petCount,
}: CardDeckContainerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const [speedDialOpen, setSpeedDialOpen] = useState(false);

  const { activePage, scrollToPage } = useDeckScroll(scrollRef, pages.length, true);
  const { scrollYProgress } = useScroll({ container: scrollRef });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 260,
    damping: 28,
    mass: 0.75,
  });

  // Reset scroll to page 0 when switching pets
  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [pet.id]);

  // Close Quick Log menu on outside click
  useEffect(() => {
    if (!speedDialOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setSpeedDialOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [speedDialOpen]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100dvh' }}>
      {/* Top-Left & Top-Right Floating Global Controls */}
      <div
        className="global-top-controls no-print"
        style={{
          position: 'fixed',
          top: 24,
          left: 38,
          right: 90,
          zIndex: 80,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap',
            pointerEvents: 'auto',
          }}
        >
          <motion.button
            type="button"
            onClick={() => {
              soundEngine.playGateReturnSound();
              onReturnToGate();
            }}
            whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
            whileTap={{ scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '8px 14px',
              borderRadius: '999px',
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 4px 14px rgba(35, 31, 32, 0.06)',
              backdropFilter: 'blur(10px)',
              color: 'var(--ink-primary)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <PawPrint size={15} color="#E87A5D" />
            <span>Return to Paw Gate</span>
          </motion.button>

          {/* Pet Switcher Pill OR Sample Mode Banner */}
          {isSampleMode ? (
            <>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--accent-sage)',
                  background: 'var(--accent-sage-soft)',
                  padding: '7px 13px',
                  borderRadius: '999px',
                  border: '1px solid rgba(91, 140, 122, 0.3)',
                  backdropFilter: 'blur(8px)',
                }}
              >
                <Sparkles size={14} />
                <span>Sample Mode · {pet.name} (Demo)</span>
              </span>

              {onExitSample && (
                <motion.button
                  type="button"
                  onClick={() => {
                    soundEngine.playTapPopSound();
                    onExitSample();
                  }}
                  whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
                  whileTap={{ scale: 0.96 }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '7px 13px',
                    borderRadius: '999px',
                    background: 'rgba(255, 255, 255, 0.94)',
                    border: '1.5px solid var(--accent-coral)',
                    color: 'var(--accent-coral)',
                    fontSize: '0.79rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <UserPlus size={14} />
                  <span>Exit Sample &amp; Add Your Pet</span>
                </motion.button>
              )}
            </>
          ) : (
            <>
              {/* Pet Switcher Pill */}
              <motion.button
                type="button"
                onClick={() => {
                  soundEngine.playTapPopSound();
                  onOpenPetHub();
                }}
                whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
                whileTap={{ scale: 0.96 }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: 'var(--ink-primary)',
                  background: 'rgba(243, 236, 225, 0.92)',
                  padding: '7px 13px',
                  borderRadius: '999px',
                  border: '1px solid var(--border-subtle)',
                  backdropFilter: 'blur(8px)',
                  cursor: 'pointer',
                }}
              >
                <span>
                  {pet.name} ·{' '}
                  <span style={{ textTransform: 'capitalize', color: 'var(--ink-secondary)' }}>
                    {pet.species}
                  </span>
                </span>
                <span
                  className="font-mono-num"
                  style={{
                    fontSize: '0.7rem',
                    background: '#FFFFFF',
                    padding: '1px 6px',
                    borderRadius: '999px',
                    color: 'var(--accent-coral)',
                  }}
                >
                  {petCount}
                </span>
                <ChevronDown size={14} color="var(--ink-secondary)" />
              </motion.button>

              {/* Direct + Add Pet Button */}
              <motion.button
                type="button"
                onClick={() => {
                  soundEngine.playTapPopSound();
                  onOpenPetHub();
                }}
                whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
                whileTap={{ scale: 0.96 }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '7px 12px',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--accent-coral)',
                  fontSize: '0.79rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <UserPlus size={14} />
                <span>+ Add Pet</span>
              </motion.button>

              {/* Guide & Sample Launcher */}
              <motion.button
                type="button"
                onClick={() => {
                  soundEngine.playTapPopSound();
                  onOpenPetHub();
                }}
                whileHover={{ y: -2, borderColor: 'var(--accent-sage)' }}
                whileTap={{ scale: 0.96 }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '7px 12px',
                  borderRadius: '999px',
                  background: 'rgba(255, 255, 255, 0.9)',
                  border: '1px solid var(--border-subtle)',
                  color: 'var(--accent-sage)',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                <BookOpen size={13} />
                <span>Sample &amp; Guide</span>
              </motion.button>
            </>
          )}

          {isOffline && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.75rem',
                fontWeight: 600,
                color: 'var(--accent-amber)',
                background: 'var(--accent-amber-soft)',
                padding: '6px 11px',
                borderRadius: '999px',
              }}
            >
              <WifiOff size={13} />
              Offline Cache
            </span>
          )}
        </div>

        {/* Top-Right Sound Toggle + Quick Log Speed-Dial */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, pointerEvents: 'auto', flexShrink: 0 }}>
          <motion.button
            type="button"
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            onClick={onToggleSound}
            whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
            whileTap={{ scale: 0.94 }}
            style={{
              width: 38,
              height: 38,
              borderRadius: '50%',
              background: 'rgba(255, 255, 255, 0.92)',
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 4px 14px rgba(35, 31, 32, 0.06)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: soundEnabled ? 'var(--accent-coral)' : 'var(--ink-secondary)',
            }}
          >
            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          </motion.button>

          <div ref={menuRef} style={{ position: 'relative' }}>
            <motion.button
              type="button"
              aria-label="Quick Log Menu"
              aria-expanded={speedDialOpen}
              onClick={() => {
                soundEngine.playTapPopSound();
                setSpeedDialOpen((prev) => !prev);
              }}
            whileHover={{ y: -2, scale: 1.03 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 500, damping: 28 }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '9px 16px',
              borderRadius: '999px',
              background: 'var(--accent-coral)',
              color: '#FFFFFF',
              border: 'none',
              boxShadow: '0 8px 22px -4px rgba(232, 122, 93, 0.45)',
              fontSize: '0.84rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <motion.span
              animate={{ rotate: speedDialOpen ? 45 : 0 }}
              transition={{ type: 'spring', stiffness: 450, damping: 24 }}
              style={{ display: 'inline-flex' }}
            >
              <Plus size={16} strokeWidth={2.6} />
            </motion.span>
            <span>Quick Log</span>
          </motion.button>

          <AnimatePresence>
            {speedDialOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.94 }}
                animate={{ opacity: 1, y: 8, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '100%',
                  width: 236,
                  background: '#FFFFFF',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '18px',
                  padding: 8,
                  boxShadow: 'var(--shadow-float)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 4,
                  zIndex: 100,
                }}
              >
                {[
                  {
                    key: 'weight' as const,
                    label: 'Log Weight',
                    sub: 'Track drift & chart',
                    icon: Scale,
                    color: '#E87A5D',
                  },
                  {
                    key: 'health' as const,
                    label: 'Log Med / Symptom / Diet',
                    sub: 'Add dose or photo note',
                    icon: HeartPulse,
                    color: '#5B8C7A',
                  },
                  {
                    key: 'care' as const,
                    label: 'Add Care Event',
                    sub: 'Vaccine, flea or vet visit',
                    icon: ShieldCheck,
                    color: '#E5A93B',
                  },
                  {
                    key: 'doc' as const,
                    label: 'Scan / Upload Vet Doc',
                    sub: 'Auto-log vaccine & Rx cards',
                    icon: ScanLine,
                    color: '#E87A5D',
                  },
                  {
                    key: 'pet' as const,
                    label: 'Add / Switch Pet',
                    sub: 'All kinds of pets supported',
                    icon: UserPlus,
                    color: '#6B625B',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <motion.button
                      key={item.key}
                      type="button"
                      whileHover={{ x: 3, backgroundColor: 'var(--bg-surface-alt)' }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setSpeedDialOpen(false);
                        onQuickAction(item.key);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '9px 11px',
                        borderRadius: '12px',
                        border: 'none',
                        background: 'transparent',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <span
                        style={{
                          width: 32,
                          height: 32,
                          borderRadius: '10px',
                          background: 'var(--bg-surface-alt)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={16} color={item.color} />
                      </span>
                      <div>
                        <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                          {item.label}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)' }}>{item.sub}</div>
                      </div>
                    </motion.button>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Scroll-Snap Deck Container */}
      <div ref={scrollRef} className="deck-scroll-container">
        <div style={{ position: 'relative', height: `${pages.length * 100}dvh` }}>
          {/* Sticky Viewport Stage Rendering the 5 Stacked Cards */}
          <div
            style={{
              position: 'sticky',
              top: 0,
              height: '100dvh',
              width: '100%',
              overflow: 'hidden',
              padding: '16px 76px 16px 24px',
            }}
            className="deck-stage-padding"
          >
            <style>{`
              @media (max-width: 900px) {
                .deck-stage-padding {
                  padding: 10px 10px 76px 10px !important;
                }
                .global-top-controls {
                  top: 16px !important;
                  left: 18px !important;
                  right: 18px !important;
                }
              }
            `}</style>
            {pages.map((page, idx) => (
              <StackedPageCard
                key={page.id}
                id={page.id}
                index={idx}
                totalPages={pages.length}
                progress={smoothProgress}
                isActive={activePage === idx}
                variant={idx % 2 === 0 ? 'light' : 'ivory'}
              >
                <div className="card-inner-stage vp-scroll">
                  {renderPage(idx, scrollToPage)}
                </div>
              </StackedPageCard>
            ))}
          </div>

          {/* 5 Snap Slots Driving Native Scroll Snap */}
          <div
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              pointerEvents: 'none',
            }}
          >
            {pages.map((page) => (
              <div
                key={`snap-${page.id}`}
                style={{
                  height: '100dvh',
                  scrollSnapAlign: 'start',
                }}
              />
            ))}
          </div>
        </div>
      </div>

      <PawNavDock pages={pages} activePage={activePage} onSelectPage={scrollToPage} />
    </div>
  );
}
