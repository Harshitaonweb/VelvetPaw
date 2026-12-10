import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import type { CareCategory } from '../../types';
import { ModalShell } from './ModalShell';
import { MagneticButton } from '../ui/MagneticButton';
import { toInputDate } from '../../lib/dateUtils';

interface AddCareModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    category: CareCategory;
    title: string;
    date_given: string;
    next_due_date?: string | null;
    clinic_name?: string | null;
    notes?: string | null;
  }) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const CATEGORIES: Array<{ key: CareCategory; label: string }> = [
  { key: 'VACCINE', label: 'Vaccine' },
  { key: 'DEWORMING', label: 'Deworming' },
  { key: 'FLEA_TICK', label: 'Flea/Tick' },
  { key: 'VET_VISIT', label: 'Vet Visit' },
];

export function AddCareModal({ open, onClose, onSubmit, onShowToast }: AddCareModalProps) {
  const [category, setCategory] = useState<CareCategory>('VACCINE');
  const [title, setTitle] = useState('');
  const [dateGiven, setDateGiven] = useState(toInputDate());
  const [nextDue, setNextDue] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return toInputDate(d.toISOString());
  });
  const [clinicName, setClinicName] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a care event title.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        category,
        title: title.trim(),
        date_given: new Date(`${dateGiven}T12:00:00`).toISOString(),
        next_due_date: nextDue ? new Date(`${nextDue}T12:00:00`).toISOString() : null,
        clinic_name: clinicName.trim() || null,
        notes: notes.trim() || null,
      });
      setTitle('');
      setClinicName('');
      setNotes('');
      onShowToast(`Added "${title.trim()}" to preventive care`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create care event');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Add Preventive Care Event"
      subtitle="Track vaccines, deworming, flea & tick protection, or wellness exams."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 5,
            padding: 4,
            borderRadius: '14px',
            background: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {CATEGORIES.map((item) => {
            const active = category === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setCategory(item.key)}
                style={{
                  position: 'relative',
                  border: 'none',
                  background: 'transparent',
                  padding: '8px 6px',
                  borderRadius: '10px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                  cursor: 'pointer',
                  zIndex: 1,
                }}
              >
                {active && (
                  <motion.span
                    layoutId="careModalCategoryPill"
                    transition={{ type: 'spring', stiffness: 450, damping: 32 }}
                    style={{
                      position: 'absolute',
                      inset: 0,
                      borderRadius: '10px',
                      backgroundColor: 'var(--accent-coral)',
                      zIndex: -1,
                    }}
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            Event Title
          </label>
          <input
            type="text"
            placeholder="e.g. FeLV Booster or Advantage II"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="vp-input"
            autoFocus
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              Date Given
            </label>
            <input
              type="date"
              value={dateGiven}
              onChange={(e) => setDateGiven(e.target.value)}
              className="vp-input font-mono-num"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              Next Due Date
            </label>
            <input
              type="date"
              value={nextDue}
              onChange={(e) => setNextDue(e.target.value)}
              className="vp-input font-mono-num"
            />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            Clinic / Brand (optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Cedar Grove Feline Clinic"
            value={clinicName}
            onChange={(e) => setClinicName(e.target.value)}
            className="vp-input"
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            Notes (optional)
          </label>
          <input
            type="text"
            placeholder="Lot number, reaction notes, or dose size"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="vp-input"
          />
        </div>

        {error && (
          <div style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 600 }}>
            {error}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 4 }}>
          <MagneticButton type="button" variant="secondary" onClick={onClose}>
            Cancel
          </MagneticButton>
          <MagneticButton type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Care Event'}
          </MagneticButton>
        </div>
      </form>
    </ModalShell>
  );
}
