import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bug, CheckCircle2, Plus, Shield, Stethoscope, Syringe, Trash2 } from 'lucide-react';
import type { CareCategory, CareEvent } from '../../types';
import { daysUntil, formatShortDate } from '../../lib/dateUtils';
import { soundEngine } from '../../lib/soundEffects';
import { MagneticButton } from '../ui/MagneticButton';

interface Page3CareTimelineProps {
  careEvents: CareEvent[];
  onOpenAddCare: () => void;
  onRollForward: (event: CareEvent) => Promise<void>;
  onDeleteCare: (id: string) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const categoryMeta: Record<
  CareCategory,
  { label: string; icon: typeof Syringe; tint: string }
> = {
  VACCINE: { label: 'Vaccine', icon: Syringe, tint: '#E87A5D' },
  DEWORMING: { label: 'Deworming', icon: Shield, tint: '#5B8C7A' },
  FLEA_TICK: { label: 'Flea & Tick', icon: Bug, tint: '#E5A93B' },
  VET_VISIT: { label: 'Vet Checkup', icon: Stethoscope, tint: '#6B625B' },
};

function getUrgency(days: number | null) {
  if (days === null) {
    return {
      color: 'var(--accent-sage)',
      bg: 'var(--accent-sage-soft)',
      label: 'Scheduled',
      progress: 0.75,
    };
  }
  if (days < 0) {
    return {
      color: 'var(--accent-crimson)',
      bg: 'var(--accent-crimson-soft)',
      label: `${Math.abs(days)}d Overdue`,
      progress: 1,
    };
  }
  if (days <= 14) {
    return {
      color: '#C78617',
      bg: 'var(--accent-amber-soft)',
      label: days === 0 ? 'Due Today' : `Due in ${days}d`,
      progress: Math.max(0.15, 1 - days / 30),
    };
  }
  return {
    color: 'var(--accent-sage)',
    bg: 'var(--accent-sage-soft)',
    label: `In ${days}d`,
    progress: Math.min(0.95, Math.max(0.2, 1 - days / 365)),
  };
}

export function Page3CareTimeline({
  careEvents,
  onOpenAddCare,
  onRollForward,
  onDeleteCare,
  onShowToast,
}: Page3CareTimelineProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [burstId, setBurstId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleMarkDone = async (ev: CareEvent) => {
    if (busyId) return;
    setBusyId(ev.id);
    setBurstId(ev.id);
    try {
      await onRollForward(ev);
      soundEngine.playSuccessChimeSound();
      onShowToast(`Rolled "${ev.title}" forward!`);
    } finally {
      setBusyId(null);
      window.setTimeout(() => setBurstId(null), 900);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 16 }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.76rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.09em',
              color: 'var(--accent-coral)',
            }}
          >
            03 · Preventive Care & Vaccine Countdown
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)' }}>
            Vaccines, Parasites & Wellness
          </h2>
        </div>

        <MagneticButton size="sm" variant="primary" onClick={onOpenAddCare}>
          <Plus size={15} />
          <span>Add Care Event</span>
        </MagneticButton>
      </div>

      {/* 2-Column Tactile Grid */}
      <style>{`
        @media (max-width: 820px) {
          .care-cards-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <div
        className="vp-scroll care-cards-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: 16,
          overflowY: 'auto',
          minHeight: 0,
          paddingRight: 4,
          paddingTop: 6,
          paddingBottom: 14,
          flex: 1,
          alignContent: 'start',
        }}
      >

        {careEvents.length === 0 && (
          <div
            style={{
              gridColumn: '1 / -1',
              padding: '36px 24px',
              borderRadius: '22px',
              background: '#FFFFFF',
              border: '1.5px dashed var(--border-subtle)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 10,
              textAlign: 'center',
              color: 'var(--ink-secondary)',
            }}
          >
            <Syringe size={26} color="var(--accent-coral)" />
            <div style={{ fontWeight: 600, color: 'var(--ink-primary)' }}>
              No preventive care events yet
            </div>
            <div style={{ fontSize: '0.84rem' }}>
              Add vaccines, deworming, flea/tick doses, or vet checkups to track countdowns.
            </div>
            <MagneticButton size="sm" variant="primary" onClick={onOpenAddCare}>
              <Plus size={14} /> Add First Care Event
            </MagneticButton>
          </div>
        )}

        {careEvents.map((ev) => {
          const meta = categoryMeta[ev.category] ?? categoryMeta.VET_VISIT;
          const Icon = meta.icon;
          const remaining = daysUntil(ev.next_due_date);
          const urgency = getUrgency(remaining);
          const isHovered = hoveredId === ev.id;
          const isBursting = burstId === ev.id;

          const ringR = 24;
          const ringC = 2 * Math.PI * ringR;
          const dashOffset = ringC * (1 - urgency.progress);

          return (
            <motion.div
              key={ev.id}
              onMouseEnter={() => setHoveredId(ev.id)}
              onMouseLeave={() => setHoveredId(null)}
              whileHover={{ y: -6 }}
              transition={{ type: 'spring', stiffness: 360, damping: 24 }}
              style={{
                position: 'relative',
                overflow: 'hidden',
                borderRadius: '22px',
                background: '#FFFFFF',
                border: isHovered
                  ? '1.5px solid var(--accent-coral)'
                  : '1.5px solid var(--border-subtle)',
                boxShadow: isHovered
                  ? '0 18px 34px -10px rgba(232, 122, 93, 0.22)'
                  : '0 4px 14px -4px rgba(35, 31, 32, 0.05)',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 14,
                minHeight: 'fit-content',
                transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
              }}
            >
              {/* Subtle Corner Paw-Print Watermark on Hover */}
              <motion.svg
                width="96"
                height="96"
                viewBox="0 0 32 32"
                fill="none"
                aria-hidden="true"
                initial={false}
                animate={{ opacity: isHovered ? 0.09 : 0, scale: isHovered ? 1 : 0.85 }}
                transition={{ duration: 0.25 }}
                style={{
                  position: 'absolute',
                  right: -12,
                  bottom: -14,
                  pointerEvents: 'none',
                }}
              >
                <ellipse cx="16" cy="21" rx="7" ry="5.5" fill="#E87A5D" />
                <circle cx="8.5" cy="12" r="2.8" fill="#E87A5D" />
                <circle cx="13.5" cy="8.5" r="2.8" fill="#E87A5D" />
                <circle cx="18.5" cy="8.5" r="2.8" fill="#E87A5D" />
                <circle cx="23.5" cy="12" r="2.8" fill="#E87A5D" />
              </motion.svg>

              {/* Celebratory Paw / Confetti Micro-Burst */}
              <AnimatePresence>
                {isBursting && (
                  <div
                    aria-hidden="true"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      pointerEvents: 'none',
                      zIndex: 10,
                    }}
                  >
                    {[0, 1, 2, 3, 4, 5].map((i) => {
                      const angle = (i / 6) * Math.PI * 2;
                      return (
                        <motion.span
                          key={i}
                          initial={{ opacity: 1, scale: 0.4, x: '50%', y: '75%' }}
                          animate={{
                            opacity: 0,
                            scale: 1.25,
                            x: `${50 + Math.cos(angle) * 38}%`,
                            y: `${65 + Math.sin(angle) * 35}%`,
                          }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.65, ease: 'easeOut' }}
                          style={{
                            position: 'absolute',
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            background: i % 2 === 0 ? '#E87A5D' : '#5B8C7A',
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </AnimatePresence>

              {/* Top Row: Category + Animated Progress Ring */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: 'var(--bg-surface-alt)',
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        color: 'var(--ink-primary)',
                      }}
                    >
                      <Icon size={13} color={meta.tint} />
                      <span>{meta.label}</span>
                    </span>

                    <span
                      className="font-mono-num"
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        background: urgency.bg,
                        color: urgency.color,
                        fontSize: '0.73rem',
                        fontWeight: 700,
                      }}
                    >
                      {urgency.label}
                    </span>
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1.14rem', color: 'var(--ink-primary)' }}>
                    {ev.title}
                  </h3>
                  {ev.clinic_name && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', marginTop: 3 }}>
                      {ev.clinic_name}
                    </div>
                  )}
                </div>

                {/* Animated Progress Ring */}
                <div style={{ position: 'relative', width: 58, height: 58, flexShrink: 0 }}>
                  <svg width="58" height="58" viewBox="0 0 58 58">
                    <circle
                      cx="29"
                      cy="29"
                      r={ringR}
                      fill="none"
                      stroke="#EDE5D9"
                      strokeWidth="5"
                    />
                    <motion.circle
                      cx="29"
                      cy="29"
                      r={ringR}
                      fill="none"
                      stroke={urgency.color}
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeDasharray={ringC}
                      initial={{ strokeDashoffset: ringC }}
                      animate={{ strokeDashoffset: dashOffset }}
                      transition={{ duration: 0.7, ease: 'easeOut' }}
                      transform="rotate(-90 29 29)"
                    />
                  </svg>
                  <div
                    className="font-mono-num"
                    style={{
                      position: 'absolute',
                      inset: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: urgency.color,
                    }}
                  >
                    {remaining === null ? '—' : remaining < 0 ? `${remaining}d` : `${remaining}d`}
                  </div>
                </div>
              </div>

              {/* Dates & Notes */}
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)', lineHeight: 1.45 }}>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                  <span>
                    Given:{' '}
                    <strong className="font-mono-num" style={{ color: 'var(--ink-primary)' }}>
                      {formatShortDate(ev.date_given)}
                    </strong>
                  </span>
                  <span>
                    Next Due:{' '}
                    <strong className="font-mono-num" style={{ color: 'var(--ink-primary)' }}>
                      {formatShortDate(ev.next_due_date)}
                    </strong>
                  </span>
                </div>
                {ev.notes && <div style={{ marginTop: 5 }}>{ev.notes}</div>}
              </div>

              {/* Footer Actions */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <MagneticButton
                  size="sm"
                  variant={remaining !== null && remaining <= 14 ? 'primary' : 'sage'}
                  disabled={busyId === ev.id}
                  onClick={() => handleMarkDone(ev)}
                >
                  <CheckCircle2 size={14} />
                  <span>{busyId === ev.id ? 'Updating...' : 'Mark Done & Roll Forward'}</span>
                </MagneticButton>

                <motion.button
                  type="button"
                  aria-label={`Delete ${ev.title}`}
                  initial={false}
                  animate={{ opacity: isHovered ? 1 : 0.35 }}
                  whileHover={{ scale: 1.12, color: 'var(--accent-crimson)' }}
                  whileTap={{ scale: 0.9 }}
                  onClick={async () => {
                    await onDeleteCare(ev.id);
                    onShowToast(`Removed "${ev.title}"`);
                  }}
                  style={{
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--bg-surface-alt)',
                    borderRadius: '10px',
                    width: 32,
                    height: 32,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <Trash2 size={14} />
                </motion.button>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
