import { useMemo } from 'react';
import type { WeightLog } from '../types';

export interface WeightDriftResult {
  latest: WeightLog | null;
  rollingAvgKg: number | null;
  driftPercent: number;
  deltaKg: number;
  isAlert: boolean;
  severity: 'normal' | 'amber' | 'crimson';
  direction: 'loss' | 'gain' | 'steady';
  summaryText: string;
}

export function useWeightDrift(allWeights: WeightLog[]): WeightDriftResult {
  return useMemo(() => {
    if (!allWeights || allWeights.length === 0) {
      return {
        latest: null,
        rollingAvgKg: null,
        driftPercent: 0,
        deltaKg: 0,
        isAlert: false,
        severity: 'normal',
        direction: 'steady',
        summaryText: 'No weigh-ins recorded yet.',
      };
    }

    const sortedDesc = [...allWeights].sort(
      (a, b) => new Date(b.recorded_at).getTime() - new Date(a.recorded_at).getTime()
    );
    const latest = sortedDesc[0];

    if (sortedDesc.length < 2) {
      return {
        latest,
        rollingAvgKg: latest.weight_kg,
        driftPercent: 0,
        deltaKg: 0,
        isAlert: false,
        severity: 'normal',
        direction: 'steady',
        summaryText: 'Log one more weigh-in to activate the 30-day drift radar.',
      };
    }

    const latestTime = new Date(latest.recorded_at).getTime();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    // Prior entries within 30 days of latest weigh-in; fallback to previous 4 entries if sparse
    const priorWithin30d = sortedDesc
      .slice(1)
      .filter((w) => latestTime - new Date(w.recorded_at).getTime() <= thirtyDaysMs);

    const baseline = priorWithin30d.length > 0 ? priorWithin30d : sortedDesc.slice(1, 5);
    const rollingAvgKg =
      baseline.reduce((sum, item) => sum + item.weight_kg, 0) / baseline.length;

    const deltaKg = latest.weight_kg - rollingAvgKg;
    const driftPercent = rollingAvgKg > 0 ? (deltaKg / rollingAvgKg) * 100 : 0;
    const absDrift = Math.abs(driftPercent);

    const isAlert = absDrift >= 5;
    const severity: 'normal' | 'amber' | 'crimson' =
      absDrift >= 7 ? 'crimson' : isAlert ? 'amber' : 'normal';
    const direction: 'loss' | 'gain' | 'steady' =
      driftPercent <= -0.5 ? 'loss' : driftPercent >= 0.5 ? 'gain' : 'steady';

    const sign = driftPercent > 0 ? '+' : '';
    const summaryText = isAlert
      ? `Weight shifted ${sign}${driftPercent.toFixed(1)}% vs. 30-day rolling avg (${rollingAvgKg.toFixed(
          2
        )} kg). Subtle weight changes >=5% in cats warrant closer appetite & hydration monitoring.`
      : `Steady within healthy variance (${sign}${driftPercent.toFixed(
          1
        )}% vs. 30-day rolling avg of ${rollingAvgKg.toFixed(2)} kg).`;

    return {
      latest,
      rollingAvgKg: Number(rollingAvgKg.toFixed(2)),
      driftPercent: Number(driftPercent.toFixed(1)),
      deltaKg: Number(deltaKg.toFixed(2)),
      isAlert,
      severity,
      direction,
      summaryText,
    };
  }, [allWeights]);
}
