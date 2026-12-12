import { motion } from 'framer-motion';
import { BookOpen, FileText, HeartPulse, PawPrint, Play, Scale, Sparkles } from 'lucide-react';
import { createMochiSampleBundle } from '../../lib/sampleMochi';
import { formatAgeFromDob } from '../../lib/dateUtils';
import { getPetAvatarSrc } from '../../lib/petAvatar';
import { soundEngine } from '../../lib/soundEffects';
import { MagneticButton } from '../ui/MagneticButton';

interface HowToUseSampleSectionProps {
  onLaunchSample: () => void;
  compact?: boolean;
}

const GUIDE_STEPS = [
  {
    step: '01',
    title: 'Add Any Companion',
    desc: 'Pick from 7 species presets or "Others +" for any pet. Everything saves automatically to your browser’s localStorage.',
    icon: PawPrint,
    color: '#E87A5D',
  },
  {
    step: '02',
    title: 'Scroll the 5-Card Deck',
    desc: 'Swipe vertically or tap the paw-pad dock to glide through Overview, Weight Radar, Preventive Care, Journal, and Vet PDF.',
    icon: Scale,
    color: '#5B8C7A',
  },
  {
    step: '03',
    title: 'Log Doses & Photos',
    desc: 'Check off active medications, roll vaccines forward in one click, and drag the Before/After slider on symptom photos.',
    icon: HeartPulse,
    color: '#E5A93B',
  },
  {
    step: '04',
    title: 'Print Vet Visit Sheet',
    desc: 'Customize sections on Page 5 for a clean single-page clinical printout or download a portable JSON backup.',
    icon: FileText,
    color: '#6B625B',
  },
];

export function HowToUseSampleSection({ onLaunchSample, compact = false }: HowToUseSampleSectionProps) {
  const sample = createMochiSampleBundle();
  const ageText = formatAgeFromDob(sample.pet.dob);

  return (
    <section
      aria-label="How to Use VelvetPaw and Sample Pet Mochi"
      style={{
        marginTop: compact ? 16 : 22,
        borderRadius: '22px',
        background: 'linear-gradient(135deg, #FDF9F3 0%, #F6EFE5 100%)',
        border: '1.5px solid var(--border-subtle)',
        padding: compact ? '16px 18px' : '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
      }}
    >
      {/* Section Header */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        <div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.74rem',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--accent-sage)',
            }}
          >
            <BookOpen size={13} />
            <span>How to Use &amp; Interactive Sample</span>
          </div>
          <h3 style={{ margin: '3px 0 0', fontSize: '1.22rem', color: 'var(--ink-primary)' }}>
            Quick Guide &amp; Meet Mochi (Sample Pet)
          </h3>
        </div>

        <span
          style={{
            fontSize: '0.74rem',
            fontWeight: 600,
            color: 'var(--ink-secondary)',
            background: '#FFFFFF',
            padding: '5px 11px',
            borderRadius: '999px',
            border: '1px solid var(--border-subtle)',
          }}
        >
          Sample data stays separate from your saved pets
        </span>
      </div>

      {/* 4-Step How-to-Use Strip */}
      <style>{`
        @media (max-width: 860px) {
          .guide-steps-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
          }
        }
        @media (max-width: 520px) {
          .guide-steps-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <div
        className="guide-steps-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 10,
        }}
      >
        {GUIDE_STEPS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.step}
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--border-subtle)',
                borderRadius: '16px',
                padding: '11px 13px',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span className="font-mono-num" style={{ fontSize: '0.7rem', fontWeight: 700, color: item.color }}>
                  STEP {item.step}
                </span>
                <Icon size={14} color={item.color} />
              </div>
              <div style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                {item.title}
              </div>
              <div style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                {item.desc}
              </div>
            </div>
          );
        })}
      </div>

      {/* Mochi Sample Preview Card */}
      <motion.div
        whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
        style={{
          background: '#FFFFFF',
          border: '1.5px solid var(--border-subtle)',
          borderRadius: '18px',
          padding: '14px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          transition: 'border-color 0.2s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 240, flex: 1 }}>
          <img
            src={getPetAvatarSrc(sample.pet)}
            alt="Mochi sample cat portrait"
            style={{
              width: 58,
              height: 58,
              borderRadius: '50%',
              objectFit: 'cover',
              border: '2px solid var(--accent-coral)',
              background: '#FAF6F0',
              flexShrink: 0,
            }}
          />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong style={{ fontSize: '1.05rem', color: 'var(--ink-primary)' }}>
                {sample.pet.name}
              </strong>
              <span
                style={{
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '999px',
                  background: 'var(--accent-sage-soft)',
                  color: 'var(--accent-sage)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Sparkles size={11} /> Sample Profile
              </span>
              <span style={{ fontSize: '0.78rem', color: 'var(--ink-secondary)' }}>
                Cat · {sample.pet.breed} · <span className="font-mono-num">{ageText}</span>
              </span>
            </div>
            <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)', marginTop: 4 }}>
              Includes 6 months of weight logs (with <strong style={{ color: 'var(--accent-crimson)' }}>-5.6% Drift Alert</strong>), 5 vaccine/care countdowns, 2 active medications, Before/After symptom photos &amp; printable Vet Summary.
            </div>
          </div>
        </div>

        <MagneticButton
          type="button"
          variant="sage"
          onClick={() => {
            soundEngine.playAnimalSound('cat');
            soundEngine.playCardSwipeSound();
            onLaunchSample();
          }}
        >
          <Play size={14} />
          <span>Explore Mochi&apos;s Sample Log</span>
        </MagneticButton>
      </motion.div>
    </section>
  );
}
