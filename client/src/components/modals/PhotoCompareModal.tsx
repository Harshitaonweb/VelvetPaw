import { useEffect, useRef, useState } from 'react';
import { MoveHorizontal } from 'lucide-react';
import type { HealthLog } from '../../types';
import { formatShortDate } from '../../lib/dateUtils';
import { ModalShell } from './ModalShell';

interface PhotoCompareModalProps {
  open: boolean;
  onClose: () => void;
  initialLog: HealthLog | null;
  photoLogs: HealthLog[];
}

export function PhotoCompareModal({
  open,
  onClose,
  initialLog,
  photoLogs,
}: PhotoCompareModalProps) {
  const [sliderPct, setSliderPct] = useState(50);
  const [beforeId, setBeforeId] = useState('');
  const [afterId, setAfterId] = useState('');
  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const chronological = [...photoLogs].sort(
    (a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime()
  );

  useEffect(() => {
    if (!open || chronological.length === 0) return;
    setSliderPct(50);
    if (initialLog) {
      // Prefer pairing same-topic logs using whole-word overlap (avoiding e.g. "ear" matching "tearfulness")
      const stopWords = new Set(['day', 'the', 'and', 'for', 'mild', 'check', 'follow', 'up', 'left', 'right']);
      const getWords = (text: string) =>
        (text.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => w.length >= 3 && !stopWords.has(w));
      const targetWords = new Set(getWords(initialLog.title));

      const scoredPartners = chronological
        .filter((l) => l.id !== initialLog.id)
        .map((l) => ({
          log: l,
          score: getWords(l.title).filter((w) => targetWords.has(w)).length,
        }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score);

      if (scoredPartners.length > 0) {
        const partner = scoredPartners[0].log;
        const partnerEarlier =
          new Date(partner.logged_at).getTime() <= new Date(initialLog.logged_at).getTime();
        setBeforeId(partnerEarlier ? partner.id : initialLog.id);
        setAfterId(partnerEarlier ? initialLog.id : partner.id);
        return;
      }

      const idx = chronological.findIndex((l) => l.id === initialLog.id);
      if (idx > 0) {
        setBeforeId(chronological[idx - 1].id);
        setAfterId(initialLog.id);
      } else {
        setBeforeId(chronological[0].id);
        setAfterId(chronological[chronological.length - 1].id);
      }
    } else {
      setBeforeId(chronological[0].id);
      setAfterId(chronological[chronological.length - 1].id);
    }
  }, [open, initialLog, photoLogs.length]);

  const beforeLog = chronological.find((l) => l.id === beforeId) ?? chronological[0];
  const afterLog = chronological.find((l) => l.id === afterId) ?? chronological[chronological.length - 1];

  const updateFromClientX = (clientX: number) => {
    if (!stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPct(Math.max(4, Math.min(96, pct)));
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      title="Visual Condition Progress"
      subtitle="Drag the divider left and right to compare healing over time."
      maxWidth={640}
    >
      {!beforeLog || !afterLog ? (
        <div style={{ color: 'var(--ink-secondary)', fontSize: '0.9rem' }}>
          Upload at least two symptom photos to compare progress.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Photo Selectors */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: 4 }}>
                BEFORE (LEFT)
              </label>
              <select
                value={beforeLog.id}
                onChange={(e) => setBeforeId(e.target.value)}
                className="vp-input"
                style={{ padding: '7px 10px', fontSize: '0.82rem' }}
              >
                {chronological.map((l) => (
                  <option key={l.id} value={l.id}>
                    {formatShortDate(l.logged_at)} · {l.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--ink-secondary)', marginBottom: 4 }}>
                AFTER (RIGHT)
              </label>
              <select
                value={afterLog.id}
                onChange={(e) => setAfterId(e.target.value)}
                className="vp-input"
                style={{ padding: '7px 10px', fontSize: '0.82rem' }}
              >
                {chronological.map((l) => (
                  <option key={l.id} value={l.id}>
                    {formatShortDate(l.logged_at)} · {l.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Interactive Before / After Slider Stage */}
          <div
            ref={stageRef}
            onPointerDown={(e) => {
              draggingRef.current = true;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              updateFromClientX(e.clientX);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) updateFromClientX(e.clientX);
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '480 / 340',
              borderRadius: '18px',
              overflow: 'hidden',
              border: '1.5px solid var(--border-subtle)',
              userSelect: 'none',
              touchAction: 'none',
              cursor: 'ew-resize',
              background: 'var(--bg-surface-alt)',
            }}
          >
            {/* After Image (Full Background) */}
            <img
              src={afterLog.photo_url!}
              alt={afterLog.title}
              draggable={false}
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />

            {/* Before Image (Clipped to sliderPct) */}
            <div
              style={{
                position: 'absolute',
                inset: 0,
                clipPath: `inset(0 ${100 - sliderPct}% 0 0)`,
              }}
            >
              <img
                src={beforeLog.photo_url!}
                alt={beforeLog.title}
                draggable={false}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                }}
              />
            </div>

            {/* Draggable Handle Bar */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${sliderPct}%`,
                transform: 'translateX(-50%)',
                width: 3,
                background: '#FFFFFF',
                boxShadow: '0 0 12px rgba(0,0,0,0.35)',
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: 'var(--accent-coral)',
                  color: '#FFFFFF',
                  border: '2.5px solid #FFFFFF',
                  boxShadow: '0 4px 14px rgba(35,31,32,0.3)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <MoveHorizontal size={17} />
              </div>
            </div>

            {/* Bottom Captions */}
            <div
              style={{
                position: 'absolute',
                bottom: 10,
                left: 12,
                background: 'rgba(35,31,32,0.75)',
                color: '#FAF6F0',
                fontSize: '0.74rem',
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: '999px',
                pointerEvents: 'none',
              }}
            >
              Before: {formatShortDate(beforeLog.logged_at)}
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: 10,
                right: 12,
                background: 'rgba(91,140,122,0.9)',
                color: '#FFFFFF',
                fontSize: '0.74rem',
                fontWeight: 600,
                padding: '4px 10px',
                borderRadius: '999px',
                pointerEvents: 'none',
              }}
            >
              After: {formatShortDate(afterLog.logged_at)}
            </div>
          </div>

          <input
            type="range"
            min={4}
            max={96}
            value={Math.round(sliderPct)}
            onChange={(e) => setSliderPct(Number(e.target.value))}
            aria-label="Before and after comparison slider"
            style={{ width: '100%', accentColor: 'var(--accent-coral)' }}
          />
        </div>
      )}
    </ModalShell>
  );
}
