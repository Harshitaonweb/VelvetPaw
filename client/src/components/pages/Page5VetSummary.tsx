import { useRef, type ChangeEvent } from 'react';
import { motion } from 'framer-motion';
import { Download, Printer, Upload, CheckCircle2, FileSpreadsheet } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, XAxis, YAxis, ReferenceArea } from 'recharts';
import type { CareEvent, HealthLog, Pet, WeightLog } from '../../types';
import { formatAgeFromDob, formatChartDate, formatShortDate } from '../../lib/dateUtils';
import { buildPetBackupJson } from '../../lib/localStore';
import { soundEngine } from '../../lib/soundEffects';
import { useWeightDrift } from '../../hooks/useWeightDrift';
import { MagneticButton } from '../ui/MagneticButton';

interface Page5VetSummaryProps {
  pet: Pet;
  weights: WeightLog[];
  careEvents: CareEvent[];
  healthLogs: HealthLog[];
  includeWeightChart: boolean;
  setIncludeWeightChart: (v: boolean) => void;
  includeVaccines: boolean;
  setIncludeVaccines: (v: boolean) => void;
  includeSymptoms: boolean;
  setIncludeSymptoms: (v: boolean) => void;
  onImportBackup: (json: unknown) => Promise<void>;
  onShowToast: (msg: string) => void;
}

interface ToggleOptionProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleSwitch({ label, checked, onChange }: ToggleOptionProps) {
  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
        padding: '10px 14px',
        borderRadius: '14px',
        background: '#FFFFFF',
        border: '1px solid var(--border-subtle)',
        cursor: 'pointer',
        userSelect: 'none',
      }}
    >
      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--ink-primary)' }}>{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => {
          soundEngine.playTapPopSound();
          onChange(!checked);
        }}
        style={{
          width: 44,
          height: 24,
          borderRadius: '999px',
          border: 'none',
          padding: 3,
          backgroundColor: checked ? 'var(--accent-sage)' : '#D5CBC0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: checked ? 'flex-end' : 'flex-start',
          cursor: 'pointer',
          transition: 'background-color 0.2s ease',
          flexShrink: 0,
        }}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          style={{
            width: 18,
            height: 18,
            borderRadius: '50%',
            background: '#FFFFFF',
            boxShadow: '0 2px 4px rgba(0,0,0,0.18)',
          }}
        />
      </button>
    </label>
  );
}

export function Page5VetSummary({
  pet,
  weights,
  careEvents,
  healthLogs,
  includeWeightChart,
  setIncludeWeightChart,
  includeVaccines,
  setIncludeVaccines,
  includeSymptoms,
  setIncludeSymptoms,
  onImportBackup,
  onShowToast,
}: Page5VetSummaryProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const drift = useWeightDrift(weights);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const weights6m = [...weights]
    .filter((w) => new Date(w.recorded_at) >= sixMonthsAgo)
    .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime())
    .map((w) => ({
      ...w,
      dateLabel: formatChartDate(w.recorded_at),
    }));

  const activeMeds = healthLogs.filter((l) => l.log_type === 'MEDICATION' && l.is_active_med);
  const recentSymptoms = healthLogs.filter((l) => l.log_type === 'SYMPTOM').slice(0, 6);

  const handlePrint = () => {
    soundEngine.playTapPopSound();
    window.print();
  };

  const handleExportJson = () => {
    soundEngine.playSuccessChimeSound();
    const payload = buildPetBackupJson(pet, weights, careEvents, healthLogs);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const slug = pet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'pet';
    const a = document.createElement('a');
    a.href = url;
    a.download = `velvetpaw-${slug}-backup.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onShowToast('Downloaded VelvetPaw JSON backup!');
  };

  const handleFileImport = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await onImportBackup(parsed);
      onShowToast('JSON backup restored successfully!');
    } catch {
      onShowToast('Invalid backup file format');
    } finally {
      e.target.value = '';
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
            05 · Vet Visit Command Center &amp; 1-Click Print Report
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)' }}>
            Clinical Summary &amp; Portable Backup
          </h2>
        </div>

        <MagneticButton variant="primary" onClick={handlePrint}>
          <Printer size={16} />
          <span>Print / Save PDF</span>
        </MagneticButton>
      </div>

      {/* Main Split: Controls + Live Clinical Sheet Preview */}
      <style>{`
        @media (max-width: 960px) {
          .vet-split-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
      <div
        className="vet-split-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '320px 1fr',
          gap: 18,
          flex: 1,
          minHeight: 0,
        }}
      >

        {/* Left Controls */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div
            style={{
              background: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '20px',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-secondary)' }}>
              Report Sections
            </div>
            <ToggleSwitch
              label="Include 6-Month Weight Chart"
              checked={includeWeightChart}
              onChange={setIncludeWeightChart}
            />
            <ToggleSwitch
              label="Include Full Vaccine History"
              checked={includeVaccines}
              onChange={setIncludeVaccines}
            />
            <ToggleSwitch
              label="Include Recent Symptom Notes"
              checked={includeSymptoms}
              onChange={setIncludeSymptoms}
            />
          </div>

          <div
            style={{
              background: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '20px',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--ink-secondary)' }}>
              Portable Data Backup
            </div>
            <MagneticButton variant="secondary" onClick={handleExportJson} style={{ width: '100%' }}>
              <Download size={15} />
              <span>Export JSON Backup</span>
            </MagneticButton>
            <MagneticButton
              variant="ghost"
              onClick={() => fileInputRef.current?.click()}
              style={{ width: '100%' }}
            >
              <Upload size={15} />
              <span>Restore from JSON</span>
            </MagneticButton>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileImport}
              style={{ display: 'none' }}
            />
          </div>
        </div>

        {/* Right: Live Preview of Single-Page Clinical Vet Summary */}
        <div
          className="vp-scroll"
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--border-subtle)',
            borderRadius: '22px',
            padding: '22px 26px',
            overflowY: 'auto',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.8)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '2px solid var(--ink-primary)', paddingBottom: 12, marginBottom: 14 }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <FileSpreadsheet size={18} color="var(--accent-coral)" />
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--ink-secondary)' }}>
                  VelvetPaw Clinical Summary
                </span>
              </div>
              <h3 style={{ margin: '4px 0 0', fontSize: '1.45rem' }}>
                {pet.name} · <span style={{ textTransform: 'capitalize' }}>{pet.species}</span>
                {pet.breed ? ` · ${pet.breed}` : ''}
              </h3>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-secondary)', marginTop: 2 }}>
                Age: <span className="font-mono-num">{formatAgeFromDob(pet.dob)}</span> · DOB:{' '}
                <span className="font-mono-num">{formatShortDate(pet.dob)}</span> · Microchip:{' '}
                <span className="font-mono-num">{pet.microchip_id || 'N/A'}</span>
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="font-mono-num" style={{ fontSize: '0.76rem', color: 'var(--ink-secondary)' }}>
                Generated {formatShortDate(new Date().toISOString())}
              </div>
              <div className="font-mono-num" style={{ fontSize: '1.08rem', fontWeight: 700, marginTop: 3 }}>
                Latest: {drift.latest ? `${drift.latest.weight_kg.toFixed(2)} kg` : '—'}
              </div>
              {drift.isAlert && (
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--accent-crimson)' }}>
                  Drift Alert: {drift.driftPercent > 0 ? '+' : ''}
                  {drift.driftPercent}% (30d)
                </div>
              )}
            </div>
          </div>

          {includeWeightChart && (
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                6-Month Weight Trend (Target: {pet.target_weight_min_kg ?? '—'}–{pet.target_weight_max_kg ?? '—'} kg)
              </div>
              <div style={{ height: 135, border: '1px solid var(--border-subtle)', borderRadius: 12, padding: '8px 12px' }}>
                {weights6m.length === 0 ? (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.82rem', color: 'var(--ink-secondary)' }}>
                    No weight logs in the past 6 months
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weights6m} margin={{ top: 8, right: 14, left: 4, bottom: 2 }}>
                      <XAxis dataKey="dateLabel" tick={{ fontSize: 10, fill: '#6B625B' }} />
                      <YAxis
                        domain={[
                          (min: number) => Math.floor((min - 0.2) * 10) / 10,
                          (max: number) => Math.ceil((max + 0.2) * 10) / 10,
                        ]}
                        tickFormatter={(v: number) => `${v.toFixed(1)}`}
                        tick={{ fontSize: 10, fill: '#6B625B', fontFamily: 'JetBrains Mono' }}
                        width={42}
                      />
                      {pet.target_weight_min_kg != null && pet.target_weight_max_kg != null && (
                        <ReferenceArea
                          y1={pet.target_weight_min_kg}
                          y2={pet.target_weight_max_kg}
                          fill="#5B8C7A"
                          fillOpacity={0.14}
                        />
                      )}
                      <Line type="monotone" dataKey="weight_kg" stroke="#E87A5D" strokeWidth={2.5} dot={{ r: 3, fill: '#E87A5D' }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          )}

          {/* Active Medications */}
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              Active Medications ({activeMeds.length})
            </div>
            {activeMeds.length === 0 ? (
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>No active medications.</div>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {activeMeds.map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '6px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-surface-alt)',
                      fontSize: '0.8rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <CheckCircle2 size={13} color="var(--accent-sage)" />
                    <strong>{m.title}</strong>
                    <span style={{ color: 'var(--ink-secondary)' }}>({m.dosage_or_detail || m.frequency})</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {includeVaccines && (
            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                Preventive Care &amp; Vaccine History
              </div>
              {careEvents.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>No care events recorded yet.</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--bg-surface-alt)' }}>
                      <th style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)' }}>Event</th>
                      <th style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)' }}>Category</th>
                      <th style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)' }}>Given</th>
                      <th style={{ textAlign: 'left', padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)' }}>Next Due</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careEvents.map((c) => (
                      <tr key={c.id}>
                        <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)', fontWeight: 600 }}>{c.title}</td>
                        <td style={{ padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)' }}>{c.category}</td>
                        <td className="font-mono-num" style={{ padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)' }}>
                          {formatShortDate(c.date_given)}
                        </td>
                        <td className="font-mono-num" style={{ padding: '6px 8px', borderBottom: '1px solid var(--border-subtle)' }}>
                          {formatShortDate(c.next_due_date)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {includeSymptoms && (
            <div>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                Recent Symptom Observations
              </div>
              {recentSymptoms.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-secondary)' }}>No recent symptoms logged.</div>
              ) : (
                <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.8rem', lineHeight: 1.55 }}>
                  {recentSymptoms.map((s) => (
                    <li key={s.id}>
                      <span className="font-mono-num" style={{ color: 'var(--ink-secondary)' }}>
                        [{formatShortDate(s.logged_at)}]
                      </span>{' '}
                      <strong>{s.title}</strong>
                      {s.dosage_or_detail ? ` — ${s.dosage_or_detail}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
