import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera } from 'lucide-react';
import type { Pet } from '../../types';
import { toInputDate } from '../../lib/dateUtils';
import { ModalShell } from './ModalShell';
import { MagneticButton } from '../ui/MagneticButton';

interface EditPetModalProps {
  open: boolean;
  pet: Pet;
  onClose: () => void;
  onSave: (payload: FormData) => Promise<void>;
  onShowToast: (msg: string) => void;
}

export function EditPetModal({ open, pet, onClose, onSave, onShowToast }: EditPetModalProps) {
  const [name, setName] = useState(pet.name);
  const [species, setSpecies] = useState(pet.species);
  const [breed, setBreed] = useState(pet.breed ?? '');
  const [dob, setDob] = useState(toInputDate(pet.dob));
  const [microchip, setMicrochip] = useState(pet.microchip_id ?? '');
  const [minKg, setMinKg] = useState(pet.target_weight_min_kg ? String(pet.target_weight_min_kg) : '');
  const [maxKg, setMaxKg] = useState(pet.target_weight_max_kg ? String(pet.target_weight_max_kg) : '');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setName(pet.name);
      setSpecies(pet.species);
      setBreed(pet.breed ?? '');
      setDob(toInputDate(pet.dob));
      setMicrochip(pet.microchip_id ?? '');
      setMinKg(pet.target_weight_min_kg ? String(pet.target_weight_min_kg) : '');
      setMaxKg(pet.target_weight_max_kg ? String(pet.target_weight_max_kg) : '');
      setAvatarFile(null);
    }
  }, [open, pet]);

  const handleAvatar = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setAvatarFile(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !species.trim()) return;
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('species', species.trim());
      fd.append('breed', breed.trim());
      fd.append('dob', new Date(`${dob}T12:00:00`).toISOString());
      fd.append('microchip_id', microchip.trim());
      fd.append('target_weight_min_kg', minKg.trim());
      fd.append('target_weight_max_kg', maxKg.trim());
      if (avatarFile) fd.append('avatar', avatarFile);
      await onSave(fd);
      onShowToast(`Updated ${name.trim()}'s profile`);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell open={open} onClose={onClose} title="Edit Pet Profile" subtitle="Update kind of pet, portrait, microchip, or target weight range.">
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="vp-input" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>
              Kind of Pet (Species or Others)
            </label>
            <input
              type="text"
              value={species}
              onChange={(e) => setSpecies(e.target.value)}
              className="vp-input"
              placeholder="Cat, Dog, Rabbit, Bird, or Other..."
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Date of Birth</label>
            <input type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="vp-input font-mono-num" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Breed / Variety</label>
            <input type="text" value={breed} onChange={(e) => setBreed(e.target.value)} className="vp-input" />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Microchip ID</label>
          <input type="text" value={microchip} onChange={(e) => setMicrochip(e.target.value)} className="vp-input font-mono-num" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Target Min (kg)</label>
            <input type="number" step="0.1" value={minKg} onChange={(e) => setMinKg(e.target.value)} className="vp-input font-mono-num" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: 4 }}>Target Max (kg)</label>
            <input type="number" step="0.1" value={maxKg} onChange={(e) => setMaxKg(e.target.value)} className="vp-input font-mono-num" />
          </div>
        </div>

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
            fontSize: '0.83rem',
            color: 'var(--ink-secondary)',
          }}
        >
          <Camera size={16} color="var(--accent-coral)" />
          <span>{avatarFile ? avatarFile.name : 'Upload new portrait photo...'}</span>
          <input type="file" accept="image/*" onChange={handleAvatar} style={{ display: 'none' }} />
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
          <MagneticButton type="button" variant="secondary" onClick={onClose}>
            Cancel
          </MagneticButton>
          <MagneticButton type="submit" variant="primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Profile'}
          </MagneticButton>
        </div>
      </form>
    </ModalShell>
  );
}
