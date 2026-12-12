import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Camera, Check, PawPrint, Plus, Sparkles, Trash2, Volume2, VolumeX } from 'lucide-react';
import type { Pet } from '../../types';
import { formatAgeFromDob, toInputDate } from '../../lib/dateUtils';
import { getPetAvatarSrc } from '../../lib/petAvatar';
import { soundEngine } from '../../lib/soundEffects';
import { MagneticButton } from '../ui/MagneticButton';
import { HowToUseSampleSection } from './HowToUseSampleSection';

interface PetHubPanelProps {
  mode: 'post-gate' | 'modal';
  pets: Pet[];
  activePetId: string | null;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  onSelectPet: (petId: string) => void;
  onCreatePet: (formData: FormData) => Promise<Pet>;
  onDeletePet?: (petId: string) => Promise<void>;
  onLaunchSample: () => void;
  onReturnToGate?: () => void;
  onClose?: () => void;
  onShowToast: (msg: string) => void;
}

const SPECIES_PRESETS = ['Cat', 'Dog', 'Rabbit', 'Bird', 'Hamster', 'Reptile', 'Guinea Pig'];

export function PetHubPanel({
  mode,
  pets,
  activePetId,
  soundEnabled = true,
  onToggleSound,
  onSelectPet,
  onCreatePet,
  onDeletePet,
  onLaunchSample,
  onReturnToGate,
  onClose,
  onShowToast,
}: PetHubPanelProps) {
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Cat');
  const [isOtherSpecies, setIsOtherSpecies] = useState(false);
  const [otherSpeciesText, setOtherSpeciesText] = useState('');
  const otherInputRef = useRef<HTMLInputElement>(null);
  const [breed, setBreed] = useState('');
  const [dob, setDob] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 2);
    return toInputDate(d.toISOString());
  });
  const [microchip, setMicrochip] = useState('');
  const [minKg, setMinKg] = useState('');
  const [maxKg, setMaxKg] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const effectiveSpecies = isOtherSpecies ? otherSpeciesText.trim() : species.trim();

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter your pet’s name.');
      return;
    }
    if (!effectiveSpecies) {
      setError('Please select a kind of pet or enter one in the Others section.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', name.trim());
      fd.append('species', effectiveSpecies);
      if (breed.trim()) fd.append('breed', breed.trim());
      fd.append('dob', new Date(`${dob}T12:00:00`).toISOString());
      if (microchip.trim()) fd.append('microchip_id', microchip.trim());
      if (minKg.trim()) fd.append('target_weight_min_kg', minKg.trim());
      if (maxKg.trim()) fd.append('target_weight_max_kg', maxKg.trim());
      if (avatarFile) fd.append('avatar', avatarFile);

      const created = await onCreatePet(fd);
      soundEngine.playAnimalSound(created.species);
      soundEngine.playSuccessChimeSound();
      onShowToast(`Added ${created.name} (${created.species}) to VelvetPaw!`);
      setName('');
      setBreed('');
      setMicrochip('');
      setMinKg('');
      setMaxKg('');
      setOtherSpeciesText('');
      setIsOtherSpecies(false);
      setSpecies('Cat');
      setAvatarFile(null);
      setAvatarPreview(null);
      onSelectPet(created.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add pet');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      style={{
        width: '100%',
        height: mode === 'post-gate' ? '100dvh' : 'auto',
        overflowY: 'auto',
        background: mode === 'post-gate' ? 'var(--bg-canvas)' : 'transparent',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-start',
        padding: mode === 'post-gate' ? '22px 24px 36px' : 0,
      }}
      className="vp-scroll"
    >
      {/* Top Bar in Post-Gate Mode (in-flow so scrolling never overlaps inputs) */}
      {mode === 'post-gate' && onReturnToGate && (
        <div
          style={{
            width: '100%',
            maxWidth: 1020,
            marginBottom: 14,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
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
            style={{
              pointerEvents: 'auto',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 15px',
              borderRadius: '999px',
              background: 'rgba(255,255,255,0.92)',
              border: '1px solid var(--border-subtle)',
              boxShadow: '0 4px 14px rgba(35,31,32,0.06)',
              color: 'var(--ink-primary)',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <PawPrint size={15} color="#E87A5D" />
            <span>Return to Paw Gate</span>
          </motion.button>

          {onToggleSound && (
            <motion.button
              type="button"
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              onClick={onToggleSound}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.94 }}
              style={{
                pointerEvents: 'auto',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '7px 13px',
                borderRadius: '999px',
                background: 'rgba(255,255,255,0.92)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--ink-secondary)',
                fontSize: '0.78rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {soundEnabled ? <Volume2 size={14} color="#E87A5D" /> : <VolumeX size={14} />}
              <span>{soundEnabled ? 'Sound On' : 'Muted'}</span>
            </motion.button>
          )}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        style={{
          width: '100%',
          maxWidth: 1020,
          background: '#FFFFFF',
          borderRadius: '28px',
          border: '1px solid var(--border-subtle)',
          boxShadow: mode === 'post-gate' ? 'var(--shadow-float)' : 'none',
          padding: mode === 'post-gate' ? '28px 30px' : '4px',
        }}
      >
        {/* Header (shown in post-gate full-screen mode; ModalShell provides header in modal mode) */}
        {mode === 'post-gate' && (
          <div
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              gap: 14,
              marginBottom: 20,
            }}
          >
            <div>
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.09em',
                  color: 'var(--accent-coral)',
                }}
              >
                <Sparkles size={13} />
                <span>VelvetPaw Companion Hub</span>
              </div>
              <h2 style={{ margin: '4px 0 0', fontSize: 'clamp(1.5rem, 2.6vw, 2rem)' }}>
                {pets.length > 0 ? 'Choose a Pet or Add Another' : 'Add Your First Pet'}
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>
                Track cats, dogs, rabbits, birds, reptiles, or any companion — all in one care deck.
              </p>
            </div>
          </div>
        )}

        {/* Two-Column Split: Existing Pets + Add Pet Form */}
        <style>{`
          @media (max-width: 820px) {
            .pet-hub-grid {
              grid-template-columns: 1fr !important;
            }
          }
        `}</style>
        <div
          className="pet-hub-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: pets.length > 0 ? '1fr 1.25fr' : '1fr',
            gap: 22,
            alignItems: 'start',
          }}
        >

          {/* Left: Existing Pets List */}
          {pets.length > 0 && (
            <div
              style={{
                background: 'var(--bg-card-2)',
                borderRadius: '22px',
                border: '1px solid var(--border-subtle)',
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 2,
                }}
              >
                <span style={{ fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-secondary)' }}>
                  Your Pets ({pets.length})
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                  Click to open deck
                </span>
              </div>

              <div
                className="vp-scroll"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  maxHeight: 370,
                  overflowY: 'auto',
                  paddingRight: 2,
                }}
              >
                {pets.map((p) => {
                  const isCurrent = p.id === activePetId;
                  return (
                    <motion.div
                      key={p.id}
                      whileHover={{ y: -2, borderColor: 'var(--accent-coral)' }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => {
                        soundEngine.playAnimalSound(p.species);
                        soundEngine.playCardSwipeSound();
                        onSelectPet(p.id);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: '11px 13px',
                        borderRadius: '18px',
                        background: '#FFFFFF',
                        border: isCurrent
                          ? '2px solid var(--accent-coral)'
                          : '1.5px solid var(--border-subtle)',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <img
                          src={getPetAvatarSrc(p)}
                          alt={p.name}
                          style={{
                            width: 50,
                            height: 50,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '1.5px solid var(--border-subtle)',
                            flexShrink: 0,
                          }}
                        />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                            <strong style={{ fontSize: '1rem', color: 'var(--ink-primary)' }}>
                              {p.name}
                            </strong>
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: 'var(--accent-coral-soft)',
                                color: 'var(--accent-coral)',
                                textTransform: 'capitalize',
                              }}
                            >
                              {p.species}
                            </span>
                          </div>
                          <div style={{ fontSize: '0.77rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                            {p.breed ? `${p.breed} · ` : ''}
                            <span className="font-mono-num">{formatAgeFromDob(p.dob)}</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                        {pets.length > 1 && onDeletePet && (
                          <button
                            type="button"
                            aria-label={`Delete ${p.name}`}
                            onClick={async (e) => {
                              e.stopPropagation();
                              await onDeletePet(p.id);
                              onShowToast(`Removed ${p.name}`);
                            }}
                            style={{
                              width: 30,
                              height: 30,
                              borderRadius: '10px',
                              border: '1px solid var(--border-subtle)',
                              background: 'var(--bg-surface-alt)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              color: 'var(--ink-secondary)',
                            }}
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                        <span
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: '11px',
                            background: isCurrent ? 'var(--accent-coral)' : 'var(--bg-surface-alt)',
                            color: isCurrent ? '#FFFFFF' : 'var(--ink-primary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {mode === 'modal' && isCurrent ? <Check size={15} /> : <ArrowRight size={15} />}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Right: Add Any Kind of Pet Form */}
          <form
            onSubmit={handleCreate}
            style={{
              background: 'var(--bg-surface-alt)',
              borderRadius: '22px',
              border: '1px solid var(--border-subtle)',
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Plus size={17} color="var(--accent-coral)" />
              <span style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--ink-primary)' }}>
                {pets.length > 0 ? 'Add Another Pet' : 'New Pet Profile'}
              </span>
            </div>

            {/* Kind of Pet / Species Quick Chips + Others Section */}
            <div>
              <label
                htmlFor="pet-species-input"
                style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, marginBottom: 6 }}
              >
                Kind of Pet (Species)
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
                {SPECIES_PRESETS.map((preset) => {
                  const selected =
                    !isOtherSpecies && species.trim().toLowerCase() === preset.toLowerCase();
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        soundEngine.playTapPopSound();
                        setIsOtherSpecies(false);
                        setSpecies(preset);
                      }}
                      style={{
                        border: selected
                          ? '1.5px solid var(--accent-coral)'
                          : '1px solid var(--border-subtle)',
                        background: selected ? 'var(--accent-coral)' : '#FFFFFF',
                        color: selected ? '#FFFFFF' : 'var(--ink-primary)',
                        borderRadius: '999px',
                        padding: '5px 12px',
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playTapPopSound();
                    setIsOtherSpecies(true);
                    window.setTimeout(() => otherInputRef.current?.focus(), 40);
                  }}
                  style={{
                    border: isOtherSpecies
                      ? '1.5px solid var(--accent-coral)'
                      : '1px dashed var(--accent-coral)',
                    background: isOtherSpecies ? 'var(--accent-coral)' : 'var(--accent-coral-soft)',
                    color: isOtherSpecies ? '#FFFFFF' : 'var(--accent-coral)',
                    borderRadius: '999px',
                    padding: '5px 13px',
                    fontSize: '0.76rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Others +
                </button>
              </div>

              {isOtherSpecies ? (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '14px',
                    background: '#FFFFFF',
                    border: '1.5px solid var(--accent-coral)',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      color: 'var(--accent-coral)',
                      marginBottom: 5,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                    }}
                  >
                    Others — Specify Any Kind of Pet
                  </div>
                  <input
                    ref={otherInputRef}
                    id="pet-species-input"
                    type="text"
                    placeholder="Type any pet (e.g. Ferret, Turtle, Hedgehog, Betta Fish, Horse, Sugar Glider)"
                    value={otherSpeciesText}
                    onChange={(e) => setOtherSpeciesText(e.target.value)}
                    className="vp-input"
                  />
                </div>
              ) : (
                <input
                  id="pet-species-input"
                  type="text"
                  placeholder="Or type any pet kind directly (e.g. Ferret, Turtle, Parrot...)"
                  value={species}
                  onChange={(e) => setSpecies(e.target.value)}
                  className="vp-input"
                />
              )}
            </div>

            {/* Name & DOB */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label
                  htmlFor="pet-name-input"
                  style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, marginBottom: 5 }}
                >
                  Pet Name *
                </label>
                <input
                  id="pet-name-input"
                  type="text"
                  placeholder="e.g. Barnaby or Kiwi"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="vp-input"
                />
              </div>
              <div>
                <label
                  htmlFor="pet-dob-input"
                  style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, marginBottom: 5 }}
                >
                  Date of Birth
                </label>
                <input
                  id="pet-dob-input"
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="vp-input font-mono-num"
                />
              </div>
            </div>

            {/* Breed & Microchip */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label
                  htmlFor="pet-breed-input"
                  style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, marginBottom: 5 }}
                >
                  Breed / Variety (optional)
                </label>
                <input
                  id="pet-breed-input"
                  type="text"
                  placeholder="e.g. Golden Retriever, Holland Lop"
                  value={breed}
                  onChange={(e) => setBreed(e.target.value)}
                  className="vp-input"
                />
              </div>
              <div>
                <label
                  htmlFor="pet-chip-input"
                  style={{ display: 'block', fontSize: '0.79rem', fontWeight: 700, marginBottom: 5 }}
                >
                  Microchip / Band ID (optional)
                </label>
                <input
                  id="pet-chip-input"
                  type="text"
                  placeholder="e.g. 985-112-..."
                  value={microchip}
                  onChange={(e) => setMicrochip(e.target.value)}
                  className="vp-input font-mono-num"
                />
              </div>
            </div>

            {/* Target Weight Range & Photo */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1.3fr', gap: 10, alignItems: 'end' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 5 }}>
                  Target Min (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Min"
                  value={minKg}
                  onChange={(e) => setMinKg(e.target.value)}
                  className="vp-input font-mono-num"
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.76rem', fontWeight: 700, marginBottom: 5 }}>
                  Target Max (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  placeholder="Max"
                  value={maxKg}
                  onChange={(e) => setMaxKg(e.target.value)}
                  className="vp-input font-mono-num"
                />
              </div>
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '9px 12px',
                  borderRadius: '14px',
                  border: '1.5px dashed var(--border-subtle)',
                  background: '#FFFFFF',
                  cursor: 'pointer',
                  fontSize: '0.78rem',
                  color: 'var(--ink-secondary)',
                  overflow: 'hidden',
                }}
              >
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="Preview"
                    style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
                  />
                ) : (
                  <Camera size={15} color="var(--accent-coral)" style={{ flexShrink: 0 }} />
                )}
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {avatarFile ? avatarFile.name : 'Photo (optional)'}
                </span>
                <input type="file" accept="image/*" onChange={handleFile} style={{ display: 'none' }} />
              </label>
            </div>

            {error && (
              <div style={{ fontSize: '0.82rem', color: 'var(--accent-crimson)', fontWeight: 600 }}>
                {error}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 4 }}>
              <MagneticButton type="submit" variant="primary" disabled={saving}>
                <Plus size={16} />
                <span>{saving ? 'Adding Pet...' : 'Add Pet & Open Care Log'}</span>
              </MagneticButton>
            </div>
          </form>
        </div>

        <HowToUseSampleSection onLaunchSample={onLaunchSample} compact={mode === 'modal'} />
      </motion.div>
    </div>
  );
}
