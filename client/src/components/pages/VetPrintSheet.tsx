import type { CareEvent, HealthLog, Pet, WeightLog } from '../../types';
import { formatAgeFromDob, formatShortDate } from '../../lib/dateUtils';
import { useWeightDrift } from '../../hooks/useWeightDrift';

interface VetPrintSheetProps {
  pet: Pet;
  weights: WeightLog[];
  careEvents: CareEvent[];
  healthLogs: HealthLog[];
  includeWeightChart: boolean;
  includeVaccines: boolean;
  includeSymptoms: boolean;
}

export function VetPrintSheet({
  pet,
  weights,
  careEvents,
  healthLogs,
  includeWeightChart,
  includeVaccines,
  includeSymptoms,
}: VetPrintSheetProps) {
  const drift = useWeightDrift(weights);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
  const weights6m = [...weights]
    .filter((w) => new Date(w.recorded_at) >= sixMonthsAgo)
    .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());

  const activeMeds = healthLogs.filter((l) => l.log_type === 'MEDICATION' && l.is_active_med);
  const recentSymptoms = healthLogs.filter((l) => l.log_type === 'SYMPTOM').slice(0, 8);

  return (
    <div id="vet-print-sheet" className="print-only-sheet">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          borderBottom: '2px solid #111',
          paddingBottom: 8,
          marginBottom: 12,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '18pt' }}>VelvetPaw — Veterinary Clinical Summary</h1>
          <div style={{ fontSize: '10pt', marginTop: 4 }}>
            <strong>Patient:</strong> {pet.name} ({pet.species}
            {pet.breed ? ` · ${pet.breed}` : ''}) &nbsp;|&nbsp; <strong>Age:</strong>{' '}
            {formatAgeFromDob(pet.dob)} &nbsp;|&nbsp; <strong>DOB:</strong> {formatShortDate(pet.dob)}{' '}
            &nbsp;|&nbsp; <strong>Microchip:</strong> {pet.microchip_id || 'N/A'}
          </div>
        </div>
        <div style={{ textAlign: 'right', fontSize: '9.5pt' }}>
          <div>
            <strong>Printed:</strong> {formatShortDate(new Date().toISOString())}
          </div>
          <div>
            <strong>Current Weight:</strong>{' '}
            {drift.latest ? `${drift.latest.weight_kg.toFixed(2)} kg` : '—'}
          </div>
          <div>
            <strong>30d Avg / Drift:</strong>{' '}
            {drift.rollingAvgKg
              ? `${drift.rollingAvgKg.toFixed(2)} kg (${drift.driftPercent > 0 ? '+' : ''}${drift.driftPercent}%)`
              : '—'}
          </div>
        </div>
      </div>

      {includeWeightChart && (
        <div className="print-section">
          <h2 style={{ fontSize: '11.5pt', margin: '0 0 6px' }}>
            6-Month Weight Log (Target Band: {pet.target_weight_min_kg ?? '—'}–
            {pet.target_weight_max_kg ?? '—'} kg)
          </h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Weight (kg)</th>
                <th>Clinical / Home Note</th>
              </tr>
            </thead>
            <tbody>
              {weights6m.length === 0 ? (
                <tr>
                  <td colSpan={3}>No weigh-ins recorded in the last 6 months</td>
                </tr>
              ) : (
                weights6m.map((w) => (
                  <tr key={w.id}>
                    <td>{formatShortDate(w.recorded_at)}</td>
                    <td>{w.weight_kg.toFixed(2)} kg</td>
                    <td>{w.note || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="print-section">
        <h2 style={{ fontSize: '11.5pt', margin: '0 0 6px' }}>Active Medications</h2>
        <table>
          <thead>
            <tr>
              <th>Medication</th>
              <th>Dosage / Detail</th>
              <th>Frequency</th>
            </tr>
          </thead>
          <tbody>
            {activeMeds.length === 0 ? (
              <tr>
                <td colSpan={3}>None currently active</td>
              </tr>
            ) : (
              activeMeds.map((m) => (
                <tr key={m.id}>
                  <td>{m.title}</td>
                  <td>{m.dosage_or_detail || '—'}</td>
                  <td>{m.frequency || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {includeVaccines && (
        <div className="print-section">
          <h2 style={{ fontSize: '11.5pt', margin: '0 0 6px' }}>
            Preventive Care &amp; Vaccine History
          </h2>
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Category</th>
                <th>Date Given</th>
                <th>Next Due</th>
                <th>Clinic / Notes</th>
              </tr>
            </thead>
            <tbody>
              {careEvents.length === 0 ? (
                <tr>
                  <td colSpan={5}>No preventive care events logged</td>
                </tr>
              ) : (
                careEvents.map((c) => (
                  <tr key={c.id}>
                    <td>{c.title}</td>
                    <td>{c.category}</td>
                    <td>{formatShortDate(c.date_given)}</td>
                    <td>{formatShortDate(c.next_due_date)}</td>
                    <td>{[c.clinic_name, c.notes].filter(Boolean).join(' · ') || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {includeSymptoms && (
        <div className="print-section">
          <h2 style={{ fontSize: '11.5pt', margin: '0 0 6px' }}>Recent Symptom Observations</h2>
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Observation</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {recentSymptoms.length === 0 ? (
                <tr>
                  <td colSpan={3}>No recent symptoms recorded</td>
                </tr>
              ) : (
                recentSymptoms.map((s) => (
                  <tr key={s.id}>
                    <td>{formatShortDate(s.logged_at)}</td>
                    <td>{s.title}</td>
                    <td>{s.dosage_or_detail || '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
