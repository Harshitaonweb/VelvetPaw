import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Copy,
  FileText,
  Pill,
  Scale,
  ShieldAlert,
  Sparkles,
  ChevronDown,
  Pencil,
  ScanLine,
} from 'lucide-react';
import type { CareEvent, HealthLog, Pet, WeightLog } from '../../types';
import { daysUntil, formatAgeFromDob, formatShortDate } from '../../lib/dateUtils';
import { getPetAvatarSrc } from '../../lib/petAvatar';
import { soundEngine } from '../../lib/soundEffects';
import { useWeightDrift } from '../../hooks/useWeightDrift';
import { MagneticButton } from '../ui/MagneticButton';
import { AnimatedCounter } from '../ui/AnimatedCounter';

interface Page1OverviewProps {
  pet: Pet;
  weights: WeightLog[];
  careEvents: CareEvent[];
  healthLogs: HealthLog[];
  documentsCount: number;
  onJumpToPage: (index: number) => void;
  onOpenLogWeight: () => void;
  onOpenLogHealth: (defaultType?: 'MEDICATION' | 'SYMPTOM' | 'DIET') => void;
  onOpenDocScanner: () => void;
  onOpenEditPet: () => void;
  onShowToast: (msg: string) => void;
}

export function Page1Overview({
  pet,
  weights,
  careEvents,
  healthLogs,
  documentsCount,
  onJumpToPage,
  onOpenLogWeight,
  onOpenLogHealth,
  onOpenDocScanner,
  onOpenEditPet,
  onShowToast,
}: Page1OverviewProps) {
  const [portraitHovered, setPortraitHovered] = useState(false);
  const [copiedChip, setCopiedChip] = useState(false);

  const drift = useWeightDrift(weights);
  const ageText = formatAgeFromDob(pet.dob);

  const nextCare = [...careEvents]
    .filter((e) => e.next_due_date)
    .sort((a, b) => new Date(a.next_due_date!).getTime() - new Date(b.next_due_date!).getTime())[0];
  const nextCareDays = nextCare ? daysUntil(nextCare.next_due_date) : null;

  const activeMeds = healthLogs.filter((l) => l.log_type === 'MEDICATION' && l.is_active_med);
  const isCat = (pet.species || '').toLowerCase().includes('cat');

  const handleCopyMicrochip = async () => {
    if (!pet.microchip_id) return;
    soundEngine.playTapPopSound();
    try {
      await navigator.clipboard.writeText(pet.microchip_id);
      setCopiedChip(true);
      onShowToast('Copied! Microchip ID saved to clipboard');
      window.setTimeout(() => setCopiedChip(false), 1800);
    } catch {
      setCopiedChip(true);
      onShowToast(`Copied! ${pet.microchip_id}`);
      window.setTimeout(() => setCopiedChip(false), 1800);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        height: '100%',
        gap: 20,
      }}
    >
      {/* Hero Grid */}
      <style>{`
        @media (max-width: 860px) {
          .overview-hero-grid {
            grid-template-columns: 1fr !important;
            gap: 20px !important;
            text-align: center;
          }
          .overview-meta-row, .overview-actions-row {
            justify-content: center !important;
          }
          .overview-kpi-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(240px, 310px) 1fr',
          gap: 36,
          alignItems: 'center',
          flex: 1,
        }}
        className="overview-hero-grid"
      >

        {/* Left: Circular Pet Portrait with Wiggling SVG Cat Ears */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <motion.div
            onHoverStart={() => {
              setPortraitHovered(true);
              if (isCat) soundEngine.playPurrSound();
              else soundEngine.playAnimalSound(pet.species);
            }}
            onHoverEnd={() => setPortraitHovered(false)}
            animate={
              portraitHovered
                ? { rotateZ: -1.8, scale: 1.03, y: -4 }
                : { rotateZ: 0, scale: 1, y: 0 }
            }
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
            style={{
              position: 'relative',
              width: 248,
              height: 248,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {/* Left & Right SVG Cat Ear Silhouettes (for cats) */}
            {isCat && (
              <>
                <motion.svg
                  width="74"
                  height="74"
                  viewBox="0 0 80 80"
                  aria-hidden="true"
                  animate={portraitHovered ? { rotate: [-6, 4, -3], y: -4 } : { rotate: 0, y: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  style={{
                    position: 'absolute',
                    top: -10,
                    left: 14,
                    zIndex: 1,
                    transformOrigin: '50% 85%',
                  }}
                >
                  <path
                    d="M14 66 L6 12 Q8 4 18 10 L66 42 Z"
                    fill="#F3ECE1"
                    stroke="#E6DDD0"
                    strokeWidth="2.5"
                  />
                  <path d="M20 56 L15 24 L52 44 Z" fill="#F2B8A6" opacity="0.72" />
                </motion.svg>

                <motion.svg
                  width="74"
                  height="74"
                  viewBox="0 0 80 80"
                  aria-hidden="true"
                  animate={portraitHovered ? { rotate: [6, -4, 3], y: -4 } : { rotate: 0, y: 0 }}
                  transition={{ duration: 0.45, ease: 'easeOut' }}
                  style={{
                    position: 'absolute',
                    top: -10,
                    right: 14,
                    zIndex: 1,
                    transformOrigin: '50% 85%',
                  }}
                >
                  <path
                    d="M66 66 L74 12 Q72 4 62 10 L14 42 Z"
                    fill="#F3ECE1"
                    stroke="#E6DDD0"
                    strokeWidth="2.5"
                  />
                  <path d="M60 56 L65 24 L28 44 Z" fill="#F2B8A6" opacity="0.72" />
                </motion.svg>
              </>
            )}

            {/* Circular Portrait Frame */}
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                width: 224,
                height: 224,
                borderRadius: '50%',
                padding: 8,
                background: 'linear-gradient(145deg, #FFFFFF 0%, #F3ECE1 100%)',
                border: portraitHovered
                  ? '2px solid var(--accent-coral)'
                  : '2px solid var(--border-subtle)',
                boxShadow: portraitHovered
                  ? '0 22px 42px -10px rgba(232, 122, 93, 0.28)'
                  : 'var(--shadow-card)',
                transition: 'border-color 0.25s ease, box-shadow 0.25s ease',
              }}
            >
              <img
                src={getPetAvatarSrc(pet)}
                alt={`${pet.name} portrait`}
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  display: 'block',
                  background: '#FAF6F0',
                }}
              />

              <motion.button
                type="button"
                aria-label="Edit pet profile"
                onClick={onOpenEditPet}
                whileHover={{ scale: 1.12 }}
                whileTap={{ scale: 0.92 }}
                style={{
                  position: 'absolute',
                  bottom: 8,
                  right: 10,
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: '#FFFFFF',
                  border: '1px solid var(--border-subtle)',
                  boxShadow: '0 4px 12px rgba(35,31,32,0.12)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  color: 'var(--ink-primary)',
                }}
              >
                <Pencil size={15} />
              </motion.button>
            </div>
          </motion.div>

          {/* Daily Pulse Badge */}
          <div
            style={{
              marginTop: 14,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 13px',
              borderRadius: '999px',
              backgroundColor: drift.isAlert ? 'var(--accent-crimson-soft)' : 'var(--accent-sage-soft)',
              color: drift.isAlert ? 'var(--accent-crimson)' : 'var(--accent-sage)',
              fontSize: '0.8rem',
              fontWeight: 700,
            }}
          >
            <Sparkles size={14} />
            <span>{drift.isAlert ? 'Weight Drift Watch Active' : 'Daily Pulse: Thriving'}</span>
          </div>
        </div>

        {/* Right: Editorial Pet Identity & 3 Interactive KPI Pills */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.09em',
                color: 'var(--accent-coral)',
                marginBottom: 6,
              }}
            >
              01 · Pet Identity & Daily Pulse
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: 'clamp(2.3rem, 4.2vw, 3.35rem)',
                lineHeight: 1.06,
                color: 'var(--ink-primary)',
              }}
            >
              {pet.name}
            </h1>
            <p
              style={{
                margin: '8px 0 0',
                fontSize: '1.05rem',
                color: 'var(--ink-secondary)',
                fontWeight: 500,
              }}
            >
              <span style={{ textTransform: 'capitalize', fontWeight: 700, color: 'var(--ink-primary)' }}>
                {pet.species}
              </span>
              {pet.breed ? ` · ${pet.breed}` : ''} ·{' '}
              <span className="font-mono-num" style={{ color: 'var(--ink-primary)', fontWeight: 600 }}>
                {ageText}
              </span>
            </p>
          </div>

          {/* Microchip ID Pill with Click-to-Copy */}
          <div
            className="overview-meta-row"
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}
          >
            {pet.microchip_id && (
              <motion.button
                type="button"
                onClick={handleCopyMicrochip}
                whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
                whileTap={{ scale: 0.96 }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 14px',
                  borderRadius: '14px',
                  background: 'var(--bg-surface-alt)',
                  border: '1px solid var(--border-subtle)',
                  cursor: 'pointer',
                  fontSize: '0.84rem',
                  color: 'var(--ink-primary)',
                }}
              >
                <span style={{ color: 'var(--ink-secondary)', fontWeight: 600 }}>Microchip</span>
                <span className="font-mono-num" style={{ fontWeight: 600 }}>
                  {pet.microchip_id}
                </span>
                {copiedChip ? (
                  <Check size={14} color="var(--accent-sage)" />
                ) : (
                  <Copy size={14} color="var(--ink-secondary)" />
                )}
              </motion.button>
            )}

            {pet.target_weight_min_kg && pet.target_weight_max_kg && (
              <span
                style={{
                  padding: '8px 14px',
                  borderRadius: '14px',
                  background: 'var(--accent-sage-soft)',
                  color: 'var(--accent-sage)',
                  fontSize: '0.83rem',
                  fontWeight: 600,
                }}
              >
                Target Band:{' '}
                <span className="font-mono-num">
                  {pet.target_weight_min_kg.toFixed(1)}–{pet.target_weight_max_kg.toFixed(1)} kg
                </span>
              </span>
            )}
          </div>

          {/* 3 Interactive KPI Pills */}
          <div
            className="overview-kpi-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
              gap: 14,
            }}
          >
            {/* KPI 1: Current Weight -> Jump to Page 2 */}
            <motion.button
              type="button"
              onClick={() => onJumpToPage(1)}
              whileHover={{ y: -4, borderColor: 'var(--accent-coral)' }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              style={{
                textAlign: 'left',
                padding: '16px 18px',
                borderRadius: '20px',
                background: 'var(--bg-card-2)',
                border: '1.5px solid var(--border-subtle)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                  CURRENT WEIGHT
                </span>
                <Scale size={16} color="#E87A5D" />
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                {drift.latest ? (
                  <AnimatedCounter value={drift.latest.weight_kg} decimals={2} suffix=" kg" />
                ) : (
                  <span className="font-mono-num">—</span>
                )}
              </div>
              <div
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: drift.isAlert ? 'var(--accent-crimson)' : 'var(--accent-sage)',
                }}
              >
                {drift.rollingAvgKg !== null
                  ? `${drift.driftPercent > 0 ? '+' : ''}${drift.driftPercent}% vs 30d avg`
                  : 'Tap to inspect curve'}
              </div>
            </motion.button>

            {/* KPI 2: Next Care Due -> Jump to Page 3 */}
            <motion.button
              type="button"
              onClick={() => onJumpToPage(2)}
              whileHover={{ y: -4, borderColor: 'var(--accent-coral)' }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              style={{
                textAlign: 'left',
                padding: '16px 18px',
                borderRadius: '20px',
                background: 'var(--bg-card-2)',
                border: '1.5px solid var(--border-subtle)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                  NEXT CARE DUE
                </span>
                <ShieldAlert
                  size={16}
                  color={
                    nextCareDays !== null && nextCareDays < 0
                      ? '#D64545'
                      : nextCareDays !== null && nextCareDays <= 14
                        ? '#E5A93B'
                        : '#5B8C7A'
                  }
                />
              </div>
              <div
                style={{
                  fontSize: '1.12rem',
                  fontWeight: 700,
                  color: 'var(--ink-primary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {nextCare ? nextCare.title : 'All caught up'}
              </div>
              <div
                className="font-mono-num"
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  color:
                    nextCareDays !== null && nextCareDays < 0
                      ? 'var(--accent-crimson)'
                      : nextCareDays !== null && nextCareDays <= 14
                        ? '#B57B14'
                        : 'var(--accent-sage)',
                }}
              >
                {nextCareDays === null
                  ? 'No upcoming dates'
                  : nextCareDays < 0
                    ? `${Math.abs(nextCareDays)}d overdue`
                    : nextCareDays === 0
                      ? 'Due today'
                      : `Due in ${nextCareDays}d (${formatShortDate(nextCare?.next_due_date)})`}
              </div>
            </motion.button>

            {/* KPI 3: Active Meds -> Jump to Page 4 */}
            <motion.button
              type="button"
              onClick={() => onJumpToPage(3)}
              whileHover={{ y: -4, borderColor: 'var(--accent-coral)' }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 420, damping: 26 }}
              style={{
                textAlign: 'left',
                padding: '16px 18px',
                borderRadius: '20px',
                background: 'var(--bg-card-2)',
                border: '1.5px solid var(--border-subtle)',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)' }}>
                  ACTIVE MEDS
                </span>
                <Pill size={16} color="#5B8C7A" />
              </div>
              <div style={{ fontSize: '1.55rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                <span className="font-mono-num">{activeMeds.length}</span>
                <span style={{ fontSize: '0.9rem', fontWeight: 500, color: 'var(--ink-secondary)', marginLeft: 6 }}>
                  {activeMeds.length === 1 ? 'regimen' : 'regimens'}
                </span>
              </div>
              <div
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: 'var(--ink-secondary)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {activeMeds[0] ? activeMeds[0].title : 'Tap to view health journal'}
              </div>
            </motion.button>
          </div>

          {/* Quick-Action Buttons */}
          <div
            className="overview-actions-row"
            style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 4 }}
          >
            <MagneticButton variant="primary" onClick={onOpenLogWeight}>
              <Scale size={16} />
              <span>+ Log Weight</span>
            </MagneticButton>
            <MagneticButton variant="sage" onClick={() => onOpenLogHealth('MEDICATION')}>
              <Pill size={16} />
              <span>+ Log Dose</span>
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={onOpenDocScanner}>
              <ScanLine size={16} color="var(--accent-coral)" />
              <span>
                Scan / Upload Docs{documentsCount > 0 ? ` (${documentsCount})` : ''}
              </span>
            </MagneticButton>
            <MagneticButton variant="secondary" onClick={() => onJumpToPage(4)}>
              <FileText size={16} />
              <span>Vet Summary</span>
            </MagneticButton>
          </div>
        </div>
      </div>

      {/* Bottom Scroll Affordance */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <motion.button
          type="button"
          onClick={() => onJumpToPage(1)}
          animate={{ y: [0, 4, 0] }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          style={{
            background: 'transparent',
            border: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            color: 'var(--ink-secondary)',
            fontSize: '0.8rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <span>Scroll deck for Weight Trend Radar</span>
          <ChevronDown size={15} />
        </motion.button>
      </div>
    </div>
  );
}
