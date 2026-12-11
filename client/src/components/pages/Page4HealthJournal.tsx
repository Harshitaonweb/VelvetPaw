import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  Check,
  Columns2,
  Pill,
  Plus,
  Stethoscope,
  Trash2,
  Utensils,
} from 'lucide-react';
import type { HealthLog, HealthLogType } from '../../types';
import { formatDateTime } from '../../lib/dateUtils';
import { soundEngine } from '../../lib/soundEffects';
import { MagneticButton } from '../ui/MagneticButton';

interface Page4HealthJournalProps {
  healthLogs: HealthLog[];
  onOpenLogHealth: (defaultType?: HealthLogType) => void;
  onGiveDose: (healthLogId: string) => Promise<void>;
  onDeleteHealthLog: (id: string) => Promise<void>;
  onOpenPhotoCompare: (symptomLog: HealthLog, allSymptomPhotos: HealthLog[]) => void;
  onShowToast: (msg: string) => void;
}

type FilterTab = 'ALL' | HealthLogType;

const FILTER_TABS: Array<{ key: FilterTab; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'MEDICATION', label: 'Medications' },
  { key: 'SYMPTOM', label: 'Symptoms' },
  { key: 'DIET', label: 'Diet' },
];

const typeBadges: Record<HealthLogType, { label: string; color: string; bg: string; icon: typeof Pill }> = {
  MEDICATION: {
    label: 'Medication',
    color: '#5B8C7A',
    bg: 'var(--accent-sage-soft)',
    icon: Pill,
  },
  SYMPTOM: {
    label: 'Symptom',
    color: '#D64545',
    bg: 'var(--accent-crimson-soft)',
    icon: Stethoscope,
  },
  DIET: {
    label: 'Diet',
    color: '#C78617',
    bg: 'var(--accent-amber-soft)',
    icon: Utensils,
  },
};

export function Page4HealthJournal({
  healthLogs,
  onOpenLogHealth,
  onGiveDose,
  onDeleteHealthLog,
  onOpenPhotoCompare,
  onShowToast,
}: Page4HealthJournalProps) {
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [justCheckedId, setJustCheckedId] = useState<string | null>(null);

  const activeMeds = useMemo(
    () => healthLogs.filter((l) => l.log_type === 'MEDICATION' && l.is_active_med),
    [healthLogs]
  );

  const symptomPhotoLogs = useMemo(
    () => healthLogs.filter((l) => l.log_type === 'SYMPTOM' && Boolean(l.photo_url)),
    [healthLogs]
  );

  const filteredLogs = useMemo(() => {
    if (filter === 'ALL') return healthLogs;
    return healthLogs.filter((l) => l.log_type === filter);
  }, [healthLogs, filter]);

  const handleDoseClick = async (med: HealthLog) => {
    setJustCheckedId(med.id);
    await onGiveDose(med.id);
    soundEngine.playSuccessChimeSound();
    onShowToast(`Logged dose for ${med.title}`);
    window.setTimeout(() => setJustCheckedId(null), 1300);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 14 }}>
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
            04 · Medication, Diet & Symptom Journal
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)' }}>
            Daily Regimens & Visual Progress
          </h2>
        </div>

        <MagneticButton size="sm" variant="primary" onClick={() => onOpenLogHealth('SYMPTOM')}>
          <Plus size={15} />
          <span>Add Health Entry</span>
        </MagneticButton>
      </div>

      {/* Top Strip: Active Medications */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid var(--border-subtle)',
          borderRadius: '20px',
          padding: '12px 16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 10,
          }}
        >
          <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Active Medications ({activeMeds.length})
          </span>
          <button
            type="button"
            onClick={() => onOpenLogHealth('MEDICATION')}
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--accent-coral)',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            + Add Medication
          </button>
        </div>

        {activeMeds.length === 0 ? (
          <div style={{ fontSize: '0.85rem', color: 'var(--ink-secondary)', padding: '6px 0' }}>
            No active daily medications.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 12,
            }}
          >
            {activeMeds.map((med) => {
              const checked = justCheckedId === med.id;
              const lastDose = med.doses?.[0];
              return (
                <motion.div
                  key={med.id}
                  whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: '16px',
                    background: 'var(--bg-card-2)',
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem', color: 'var(--ink-primary)' }}>
                      {med.title}
                    </div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                      {med.frequency || 'As directed'} · {med.dosage_or_detail || ''}
                    </div>
                    {lastDose && (
                      <div className="font-mono-num" style={{ fontSize: '0.71rem', color: 'var(--accent-sage)', marginTop: 2 }}>
                        Last given: {formatDateTime(lastDose.administered_at)}
                      </div>
                    )}
                  </div>

                  <motion.button
                    type="button"
                    onClick={() => handleDoseClick(med)}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.92 }}
                    animate={{
                      backgroundColor: checked ? '#5B8C7A' : '#E87A5D',
                    }}
                    transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                    style={{
                      border: 'none',
                      borderRadius: '12px',
                      padding: '8px 13px',
                      color: '#FFFFFF',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <AnimatePresence mode="wait">
                      {checked ? (
                        <motion.span
                          key="check"
                          initial={{ scale: 0.3, rotate: -30 }}
                          animate={{ scale: 1.1, rotate: 0 }}
                          exit={{ scale: 0.5 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Check size={14} strokeWidth={3} />
                          <span>Given!</span>
                        </motion.span>
                      ) : (
                        <motion.span
                          key="give"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        >
                          <Pill size={13} />
                          <span>Give Dose</span>
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </motion.button>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div
          style={{
            display: 'inline-flex',
            padding: 4,
            borderRadius: '14px',
            background: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {FILTER_TABS.map((tab) => {
            const active = filter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  soundEngine.playTapPopSound();
                  setFilter(tab.key);
                }}
                style={{
                  position: 'relative',
                  border: 'none',
                  background: 'transparent',
                  padding: '6px 14px',
                  borderRadius: '10px',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                  cursor: 'pointer',
                  zIndex: 1,
                }}
              >
                {active && (
                  <motion.span
                    layoutId="journalFilterTab"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '10px',
                      backgroundColor: 'var(--ink-primary)',
                      zIndex: -1,
                    }}
                  />
                )}
                {tab.label}
              </button>
            );
          })}
        </div>

        {symptomPhotoLogs.length >= 2 && (
          <MagneticButton
            size="sm"
            variant="secondary"
            onClick={() => onOpenPhotoCompare(symptomPhotoLogs[0], symptomPhotoLogs)}
          >
            <Columns2 size={14} color="var(--accent-coral)" />
            <span>Compare Symptom Photos</span>
          </MagneticButton>
        )}
      </div>

      {/* Main Feed: Filterable Timeline */}
      <div
        className="vp-scroll"
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
          gap: 12,
          alignContent: 'start',
          paddingRight: 4,
        }}
      >
        <AnimatePresence mode="popLayout">
          {filteredLogs.map((log) => {
            const meta = typeBadges[log.log_type];
            const Icon = meta.icon;
            return (
              <motion.article
                key={log.id}
                layout
                initial={{ opacity: 0, scale: 0.95, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94 }}
                whileHover={{ y: -3, borderColor: 'var(--accent-coral)' }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: '18px',
                  padding: '14px 16px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 7 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '3px 9px',
                        borderRadius: '999px',
                        background: meta.bg,
                        color: meta.color,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                      }}
                    >
                      <Icon size={12} />
                      <span>{meta.label}</span>
                    </span>
                    <span className="font-mono-num" style={{ fontSize: '0.73rem', color: 'var(--ink-secondary)' }}>
                      {formatDateTime(log.logged_at)}
                    </span>
                  </div>

                  <h3 style={{ margin: 0, fontSize: '1rem', color: 'var(--ink-primary)' }}>{log.title}</h3>
                  {log.dosage_or_detail && (
                    <p style={{ margin: '5px 0 0', fontSize: '0.82rem', color: 'var(--ink-secondary)', lineHeight: 1.4 }}>
                      {log.dosage_or_detail}
                    </p>
                  )}
                </div>

                {log.photo_url && (
                  <div
                    style={{
                      position: 'relative',
                      borderRadius: '12px',
                      overflow: 'hidden',
                      border: '1px solid var(--border-subtle)',
                      height: 112,
                      background: 'var(--bg-surface-alt)',
                    }}
                  >
                    <img
                      src={log.photo_url}
                      alt={log.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        background: 'rgba(35,31,32,0.72)',
                        color: '#FAF6F0',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        padding: '3px 7px',
                        borderRadius: '999px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                      }}
                    >
                      <Camera size={11} /> Photo Attached
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  {log.log_type === 'SYMPTOM' && log.photo_url && symptomPhotoLogs.length >= 2 ? (
                    <MagneticButton
                      size="sm"
                      variant="secondary"
                      onClick={() => onOpenPhotoCompare(log, symptomPhotoLogs)}
                    >
                      <Columns2 size={13} color="var(--accent-coral)" />
                      <span>Compare Progress</span>
                    </MagneticButton>
                  ) : (
                    <span style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
                      {log.frequency ? `Schedule: ${log.frequency}` : ''}
                    </span>
                  )}

                  <motion.button
                    type="button"
                    aria-label={`Delete ${log.title}`}
                    whileHover={{ scale: 1.12, color: 'var(--accent-crimson)' }}
                    whileTap={{ scale: 0.9 }}
                    onClick={async () => {
                      await onDeleteHealthLog(log.id);
                      onShowToast('Journal entry deleted');
                    }}
                    style={{
                      border: '1px solid var(--border-subtle)',
                      background: 'var(--bg-surface-alt)',
                      borderRadius: '9px',
                      width: 30,
                      height: 30,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <Trash2 size={13} />
                  </motion.button>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
