import { useState, type FormEvent } from 'react';
import { ModalShell } from './ModalShell';
import { MagneticButton } from '../ui/MagneticButton';
import { toInputDate } from '../../lib/dateUtils';

interface LogWeightModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { weight_kg: number; recorded_at?: string; note?: string | null }) => Promise<void>;
  onShowToast: (msg: string) => void;
}

export function LogWeightModal({ open, onClose, onSubmit, onShowToast }: LogWeightModalProps) {
  const [weightKg, setWeightKg] = useState('');
  const [date, setDate] = useState(toInputDate());
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const num = Number.parseFloat(weightKg);
    if (Number.isNaN(num) || num <= 0 || num > 40) {
      setError('Enter a valid feline weight between 0.1 and 40 kg.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSubmit({
        weight_kg: num,
        recorded_at: new Date(`${date}T10:00:00`).toISOString(),
        note: note.trim() || null,
      });
      setWeightKg('');
      setNote('');
      onShowToast(`Logged ${num.toFixed(2)} kg weigh-in`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save weight log');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Log Weight"
      subtitle="Updates the weight curve and 30-day feline drift radar."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            Weight (kg)
          </label>
          <input
            type="number"
            step="0.01"
            min="0.1"
            max="40"
            placeholder="e.g. 4.18"
            value={weightKg}
            onChange={(e) => setWeightKg(e.target.value)}
            className="vp-input font-mono-num"
            autoFocus
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            Date Recorded
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="vp-input font-mono-num"
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            Context Note (optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Morning weigh-in before breakfast"
            value={note}
            onChange={(e) => setNote(e.target.value)}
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
            {saving ? 'Saving...' : 'Save Weigh-In'}
          </MagneticButton>
        </div>
      </form>
    </ModalShell>
  );
}
