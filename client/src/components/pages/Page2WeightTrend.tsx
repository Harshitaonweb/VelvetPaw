import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Check, Pencil, Plus, Scale, Trash2, TrendingDown, TrendingUp, X } from 'lucide-react';
import type { Pet, WeightLog, WeightRange } from '../../types';
import { useWeightDrift } from '../../hooks/useWeightDrift';
import { formatChartDate, formatShortDate } from '../../lib/dateUtils';
import { soundEngine } from '../../lib/soundEffects';
import { MagneticButton } from '../ui/MagneticButton';

interface Page2WeightTrendProps {
  pet: Pet;
  weights: WeightLog[];
  onOpenLogWeight: () => void;
  onUpdateWeight: (id: string, data: { weight_kg?: number; note?: string | null }) => Promise<void>;
  onDeleteWeight: (id: string) => Promise<void>;
  onShowToast: (msg: string) => void;
}

const RANGES: WeightRange[] = ['1M', '3M', '6M', '1Y', 'ALL'];

function filterByRange(weights: WeightLog[], range: WeightRange): WeightLog[] {
  const sorted = [...weights].sort(
    (a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime()
  );
  if (range === 'ALL') return sorted;

  const cutoff = new Date();
  if (range === '1M') cutoff.setMonth(cutoff.getMonth() - 1);
  else if (range === '3M') cutoff.setMonth(cutoff.getMonth() - 3);
  else if (range === '6M') cutoff.setMonth(cutoff.getMonth() - 6);
  else if (range === '1Y') cutoff.setFullYear(cutoff.getFullYear() - 1);

  return sorted.filter((w) => new Date(w.recorded_at) >= cutoff);
}

interface PawDotProps {
  cx?: number;
  cy?: number;
  payload?: WeightLog;
  highlightedId: string | null;
}

function PawChartDot({ cx, cy, payload, highlightedId }: PawDotProps) {
  if (cx === undefined || cy === undefined || !payload) return null;
  const isHighlighted = highlightedId === payload.id;
  const scale = isHighlighted ? 1.45 : 1;

  return (
    <g transform={`translate(${cx}, ${cy}) scale(${scale})`} style={{ transition: 'transform 0.2s ease' }}>
      {isHighlighted && <circle r={12} fill="rgba(232, 122, 93, 0.22)" />}
      <ellipse cx={0} cy={2} rx={4.2} ry={3.2} fill="#E87A5D" stroke="#FFFFFF" strokeWidth={1.1} />
      <circle cx={-4.2} cy={-2.6} r={1.55} fill="#E87A5D" />
      <circle cx={-1.5} cy={-4.6} r={1.55} fill="#E87A5D" />
      <circle cx={1.5} cy={-4.6} r={1.55} fill="#E87A5D" />
      <circle cx={4.2} cy={-2.6} r={1.55} fill="#E87A5D" />
    </g>
  );
}

export function Page2WeightTrend({
  pet,
  weights,
  onOpenLogWeight,
  onUpdateWeight,
  onDeleteWeight,
  onShowToast,
}: Page2WeightTrendProps) {
  const [range, setRange] = useState<WeightRange>('6M');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editNote, setEditNote] = useState('');

  const drift = useWeightDrift(weights);

  const filtered = useMemo(() => filterByRange(weights, range), [weights, range]);
  const chartData = useMemo(
    () =>
      filtered.map((w) => ({
        ...w,
        dateLabel: formatChartDate(w.recorded_at),
      })),
    [filtered]
  );

  const yDomain = useMemo<[number, number]>(() => {
    const vals = filtered.map((w) => w.weight_kg);
    if (pet.target_weight_min_kg) vals.push(pet.target_weight_min_kg);
    if (pet.target_weight_max_kg) vals.push(pet.target_weight_max_kg);
    if (vals.length === 0) return [3, 6];
    const min = Math.floor((Math.min(...vals) - 0.35) * 10) / 10;
    const max = Math.ceil((Math.max(...vals) + 0.35) * 10) / 10;
    return [Math.max(0.5, min), max];
  }, [filtered, pet.target_weight_min_kg, pet.target_weight_max_kg]);

  const listDescending = useMemo(
    () =>
      [...filtered].sort(
        (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
      ),
    [filtered]
  );

  const startEdit = (w: WeightLog) => {
    setEditingId(w.id);
    setEditValue(String(w.weight_kg));
    setEditNote(w.note ?? '');
  };

  const saveEdit = async (id: string) => {
    const num = Number.parseFloat(editValue);
    if (Number.isNaN(num) || num <= 0) {
      onShowToast('Please enter a valid positive weight in kg');
      return;
    }
    await onUpdateWeight(id, { weight_kg: num, note: editNote.trim() || null });
    soundEngine.playSuccessChimeSound();
    setEditingId(null);
    onShowToast('Weight entry updated');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 16 }}>
      {/* Header Row */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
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
            02 · Weight Trend & Health Drift Radar
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)' }}>
            Weight Curve & Target Zone
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {/* Timeframe Switcher with Shared Layout Pill */}
          <div
            style={{
              display: 'inline-flex',
              padding: 4,
              borderRadius: '14px',
              background: 'var(--bg-surface-alt)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {RANGES.map((tab) => {
              const active = range === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    soundEngine.playTapPopSound();
                    setRange(tab);
                  }}
                  style={{
                    position: 'relative',
                    border: 'none',
                    background: 'transparent',
                    padding: '6px 12px',
                    borderRadius: '10px',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    color: active ? '#FFFFFF' : 'var(--ink-secondary)',
                    cursor: 'pointer',
                    zIndex: 1,
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="weightRangeTab"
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
                  <span className="font-mono-num">{tab}</span>
                </button>
              );
            })}
          </div>

          <MagneticButton size="sm" variant="primary" onClick={onOpenLogWeight}>
            <Plus size={15} />
            <span>Log Weight</span>
          </MagneticButton>
        </div>
      </div>

      {/* Automatic Health Drift Alert Banner (>= 5% shift) */}
      <AnimatePresence>
        {drift.isAlert && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              padding: '12px 16px',
              borderRadius: '16px',
              background:
                drift.severity === 'crimson'
                  ? 'var(--accent-crimson-soft)'
                  : 'var(--accent-amber-soft)',
              border: `1.5px solid ${
                drift.severity === 'crimson'
                  ? 'rgba(214, 69, 69, 0.36)'
                  : 'rgba(229, 169, 59, 0.45)'
              }`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: '10px',
                  background: drift.severity === 'crimson' ? '#D64545' : '#E5A93B',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <AlertTriangle size={18} />
              </span>
              <div>
                <div
                  style={{
                    fontSize: '0.88rem',
                    fontWeight: 700,
                    color: drift.severity === 'crimson' ? '#9C2626' : '#855809',
                  }}
                >
                  Feline Health Drift Radar: {drift.driftPercent > 0 ? '+' : ''}
                  {drift.driftPercent}% Shift Detected
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-primary)' }}>
                  {drift.summaryText}
                </div>
              </div>
            </div>
            <div
              className="font-mono-num"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontWeight: 700,
                fontSize: '0.9rem',
                color: drift.severity === 'crimson' ? 'var(--accent-crimson)' : '#9C690C',
                flexShrink: 0,
              }}
            >
              {drift.direction === 'loss' ? <TrendingDown size={17} /> : <TrendingUp size={17} />}
              <span>
                {drift.deltaKg > 0 ? '+' : ''}
                {drift.deltaKg} kg
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Split: Recharts Canvas + Interactive History List */}
      <div
        className="weight-split-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '1.65fr 1fr',
          gap: 18,
          flex: 1,
          minHeight: 0,
        }}
      >
        <style>{`
          @media (max-width: 960px) {
            .weight-split-grid {
              grid-template-columns: 1fr !important;
            }
          }
        `}</style>

        {/* Chart Panel */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '22px',
            border: '1px solid var(--border-subtle)',
            padding: '16px 18px 10px',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 240,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 8,
              fontSize: '0.78rem',
              color: 'var(--ink-secondary)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: 3,
                    background: 'rgba(91, 140, 122, 0.25)',
                    border: '1px solid var(--accent-sage)',
                  }}
                />
                Healthy Target ({pet.target_weight_min_kg ?? '—'}–{pet.target_weight_max_kg ?? '—'} kg)
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    background: 'var(--accent-coral)',
                  }}
                />
                Recorded Weigh-In
              </span>
            </div>
            {drift.rollingAvgKg && (
              <span className="font-mono-num">30d Avg: {drift.rollingAvgKg.toFixed(2)} kg</span>
            )}
          </div>

          <div style={{ flex: 1, minHeight: 200 }}>
            {chartData.length === 0 ? (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  color: 'var(--ink-secondary)',
                  textAlign: 'center',
                }}
              >
                <Scale size={28} color="var(--accent-coral)" />
                <div style={{ fontSize: '0.92rem', fontWeight: 600 }}>
                  No weigh-ins logged for {pet.name} in this range yet.
                </div>
                <MagneticButton size="sm" variant="primary" onClick={onOpenLogWeight}>
                  <Plus size={14} /> Log First Weight
                </MagneticButton>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 14, right: 16, left: 4, bottom: 4 }}>
                <defs>
                  <linearGradient id="velvetWeightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E87A5D" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#E87A5D" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="#EDE5D9" vertical={false} />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fill: '#6B625B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={{ stroke: '#E6DDD0' }}
                  tickLine={false}
                />
                <YAxis
                  domain={yDomain}
                  width={54}
                  tick={{ fill: '#6B625B', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                  axisLine={false}
                  tickLine={false}
                  unit=" kg"
                />
                {pet.target_weight_min_kg != null && pet.target_weight_max_kg != null && (
                  <ReferenceArea
                    y1={pet.target_weight_min_kg}
                    y2={pet.target_weight_max_kg}
                    fill="#5B8C7A"
                    fillOpacity={0.14}
                    stroke="#5B8C7A"
                    strokeOpacity={0.35}
                    strokeDasharray="3 3"
                  />
                )}
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload[0]) return null;
                    const item = payload[0].payload as WeightLog;
                    return (
                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.92)',
                          backdropFilter: 'blur(10px)',
                          border: '1px solid var(--border-subtle)',
                          borderRadius: '14px',
                          padding: '10px 14px',
                          boxShadow: 'var(--shadow-card)',
                        }}
                      >
                        <div className="font-mono-num" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                          {formatShortDate(item.recorded_at)}
                        </div>
                        <div
                          className="font-mono-num"
                          style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--accent-coral)' }}
                        >
                          {item.weight_kg.toFixed(2)} kg
                        </div>
                        {item.note && (
                          <div style={{ fontSize: '0.78rem', color: 'var(--ink-primary)', marginTop: 3 }}>
                            {item.note}
                          </div>
                        )}
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="weight_kg"
                  stroke="#E87A5D"
                  strokeWidth={3}
                  fill="url(#velvetWeightGrad)"
                  dot={(props) => (
                    <PawChartDot
                      key={props.payload?.id ?? props.index}
                      cx={props.cx}
                      cy={props.cy}
                      payload={props.payload}
                      highlightedId={hoveredId}
                    />
                  )}
                  activeDot={(props) => (
                    <PawChartDot
                      cx={props.cx}
                      cy={props.cy}
                      payload={props.payload}
                      highlightedId={props.payload?.id ?? null}
                    />
                  )}
                />
              </AreaChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Interactive History List */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: '22px',
            border: '1px solid var(--border-subtle)',
            padding: '14px 14px',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 4px 10px',
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <span style={{ fontSize: '0.84rem', fontWeight: 700 }}>
              Weigh-In History ({listDescending.length})
            </span>
            <span style={{ fontSize: '0.74rem', color: 'var(--ink-secondary)' }}>
              Click row to edit
            </span>
          </div>

          <div
            className="vp-scroll"
            style={{
              flex: 1,
              overflowY: 'auto',
              marginTop: 8,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              paddingRight: 4,
            }}
          >
            {listDescending.map((entry) => {
              const isEditing = editingId === entry.id;
              const isHovered = hoveredId === entry.id;
              return (
                <motion.div
                  key={entry.id}
                  layout
                  onMouseEnter={() => setHoveredId(entry.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '14px',
                    border: isHovered
                      ? '1.5px solid var(--accent-coral)'
                      : '1px solid var(--border-subtle)',
                    background: isHovered ? 'var(--bg-card-2)' : 'var(--bg-surface-alt)',
                    transition: 'border-color 0.2s ease, background-color 0.2s ease',
                  }}
                >
                  {isEditing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <input
                          type="number"
                          step="0.01"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          className="vp-input font-mono-num"
                          style={{ padding: '6px 10px', width: 96 }}
                          aria-label="Edit weight in kg"
                        />
                        <input
                          type="text"
                          value={editNote}
                          onChange={(e) => setEditNote(e.target.value)}
                          placeholder="Optional note"
                          className="vp-input"
                          style={{ padding: '6px 10px', flex: 1 }}
                          aria-label="Edit weight note"
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => saveEdit(entry.id)}
                          style={{
                            border: 'none',
                            borderRadius: '8px',
                            padding: '5px 10px',
                            background: 'var(--accent-sage)',
                            color: '#FFFFFF',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            cursor: 'pointer',
                          }}
                        >
                          <Check size={13} /> Save
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteWeight(entry.id);
                            setEditingId(null);
                            onShowToast('Weight entry deleted');
                          }}
                          style={{
                            border: 'none',
                            borderRadius: '8px',
                            padding: '5px 10px',
                            background: 'var(--accent-crimson-soft)',
                            color: 'var(--accent-crimson)',
                            fontSize: '0.76rem',
                            fontWeight: 700,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            cursor: 'pointer',
                          }}
                        >
                          <Trash2 size={13} /> Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          style={{
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '8px',
                            padding: '5px 9px',
                            background: '#FFFFFF',
                            color: 'var(--ink-secondary)',
                            fontSize: '0.76rem',
                            cursor: 'pointer',
                          }}
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div
                      onClick={() => startEdit(entry)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <Scale size={13} color="var(--accent-coral)" />
                          <span className="font-mono-num" style={{ fontWeight: 700, fontSize: '0.94rem' }}>
                            {entry.weight_kg.toFixed(2)} kg
                          </span>
                          <span className="font-mono-num" style={{ fontSize: '0.75rem', color: 'var(--ink-secondary)' }}>
                            {formatShortDate(entry.recorded_at)}
                          </span>
                        </div>
                        {entry.note && (
                          <div
                            style={{
                              fontSize: '0.77rem',
                              color: 'var(--ink-secondary)',
                              marginTop: 2,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            {entry.note}
                          </div>
                        )}
                      </div>
                      <Pencil size={13} color="var(--ink-secondary)" style={{ flexShrink: 0, opacity: isHovered ? 1 : 0.45 }} />
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
