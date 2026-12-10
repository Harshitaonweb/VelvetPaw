import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Camera } from 'lucide-react';
import type { HealthLogType } from '../../types';
import { ModalShell } from './ModalShell';
import { MagneticButton } from '../ui/MagneticButton';

interface LogHealthModalProps {
  open: boolean;
  defaultType: HealthLogType;
  onClose: () => void;
  onSubmit: (formData: FormData) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const LOG_TYPES: Array<{ key: HealthLogType; label: string }> = [
  { key: 'MEDICATION', label: 'Medication' },
  { key: 'SYMPTOM', label: 'Symptom' },
  { key: 'DIET', label: 'Diet' },
];

export function LogHealthModal({
  open,
  defaultType,
  onClose,
  onSubmit,
  onShowToast,
}: LogHealthModalProps) {
  const [logType, setLogType] = useState<HealthLogType>(defaultType);
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [frequency, setFrequency] = useState('Once daily');
  const [isActiveMed, setIsActiveMed] = useState(true);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setLogType(defaultType);
      setError(null);
    }
  }, [open, defaultType]);

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for this entry.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('log_type', logType);
      fd.append('title', title.trim());
      if (detail.trim()) fd.append('dosage_or_detail', detail.trim());
      if (logType === 'MEDICATION') {
        fd.append('frequency', frequency.trim() || 'As needed');
        fd.append('is_active_med', String(isActiveMed));
      } else {
        fd.append('is_active_med', 'false');
      }
      if (photoFile) {
        fd.append('photo', photoFile);
      }

      await onSubmit(fd);
      setTitle('');
      setDetail('');
      setPhotoFile(null);
      setPreviewUrl(null);
      onShowToast(`Added ${logType.toLowerCase()} entry`);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save entry');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Log Health Entry"
      subtitle="Add a medication regimen, symptom observation with photo, or diet note."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* Pill Selector */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 6,
            padding: 4,
            borderRadius: '14px',
            background: 'var(--bg-surface-alt)',
            border: '1px solid var(--border-subtle)',
          }}
        >
          {LOG_TYPES.map((item) => {
            const active = logType === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setLogType(item.key)}
                style={{
                  position: 'relative',
                  border: 'none',
                  background: 'transparent',
                  padding: '8px 10px',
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
                    layoutId="healthModalTypePill"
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
            Title
          </label>
          <input
            type="text"
            placeholder={
              logType === 'MEDICATION'
                ? 'e.g. Probiotic Sprinkle'
                : logType === 'SYMPTOM'
                  ? 'e.g. Right Eye Squinting Follow-Up'
                  : 'e.g. Warm Chicken Broth Hydration'
            }
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="vp-input"
            autoFocus
          />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
            {logType === 'MEDICATION' ? 'Dosage / Instructions' : 'Observation Details'}
          </label>
          <textarea
            rows={2}
            placeholder="Notes, dosage, appetite, or visual condition..."
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            className="vp-input"
            style={{ resize: 'vertical' }}
          />
        </div>

        {logType === 'MEDICATION' && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'center' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                Frequency
              </label>
              <input
                type="text"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="vp-input"
              />
            </div>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginTop: 20,
                fontSize: '0.83rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={isActiveMed}
                onChange={(e) => setIsActiveMed(e.target.checked)}
                style={{ accentColor: 'var(--accent-coral)', width: 16, height: 16 }}
              />
              Active Daily
            </label>
          </div>
        )}

        {logType === 'SYMPTOM' && (
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              Progress Photo (optional)
            </label>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 14px',
                borderRadius: '14px',
                border: '1.5px dashed var(--border-subtle)',
                background: 'var(--bg-card-2)',
                cursor: 'pointer',
                fontSize: '0.84rem',
                color: 'var(--ink-secondary)',
              }}
            >
              <Camera size={16} color="var(--accent-coral)" />
              <span>{photoFile ? photoFile.name : 'Choose photo for visual comparison...'}</span>
              <input type="file" accept="image/*" onChange={handlePhotoChange} style={{ display: 'none' }} />
            </label>
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Symptom preview"
                style={{
                  marginTop: 8,
                  width: '100%',
                  height: 110,
                  objectFit: 'cover',
                  borderRadius: 12,
                  border: '1px solid var(--border-subtle)',
                }}
              />
            )}
          </div>
        )}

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
            {saving ? 'Saving...' : 'Save Entry'}
          </MagneticButton>
        </div>
      </form>
    </ModalShell>
  );
}
