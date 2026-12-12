import type { CareEvent, HealthLog, Pet, WeightLog } from '../types';

function svgUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function daysAgoIso(days: number, hour = 10): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

function daysFromNowIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

const SAMPLE_EAR_BEFORE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F7EFE5"/>
  <path d="M130 290 L110 85 Q120 45 160 65 L325 185 Q355 215 330 290 Z" fill="#F3DFC8" stroke="#D2B495" stroke-width="4"/>
  <path d="M150 265 L140 112 Q148 92 172 104 L290 192 Q305 215 290 265 Z" fill="#F7CEC4"/>
  <ellipse cx="205" cy="175" rx="44" ry="30" fill="#D64545" opacity="0.34"/>
  <ellipse cx="205" cy="175" rx="24" ry="16" fill="#E87A5D" opacity="0.55"/>
  <circle cx="195" cy="168" r="5" fill="#D64545" opacity="0.65"/>
  <circle cx="218" cy="182" r="4" fill="#D64545" opacity="0.65"/>
  <rect x="20" y="20" width="175" height="34" rx="17" fill="#231F20" opacity="0.78"/>
  <text x="107" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#FAF6F0" text-anchor="middle">DAY 1 · MILD REDNESS</text>
</svg>`);

const SAMPLE_EAR_AFTER = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F3F7F4"/>
  <path d="M130 290 L110 85 Q120 45 160 65 L325 185 Q355 215 330 290 Z" fill="#F3DFC8" stroke="#D2B495" stroke-width="4"/>
  <path d="M150 265 L140 112 Q148 92 172 104 L290 192 Q305 215 290 265 Z" fill="#F9DDD7"/>
  <ellipse cx="205" cy="175" rx="40" ry="26" fill="#5B8C7A" opacity="0.1"/>
  <rect x="275" y="20" width="185" height="34" rx="17" fill="#5B8C7A" opacity="0.92"/>
  <text x="367" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">DAY 7 · SKIN CLEAR</text>
</svg>`);

const SAMPLE_EYE_BEFORE = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F8EFE6"/>
  <ellipse cx="240" cy="175" rx="165" ry="125" fill="#F7E7D5"/>
  <ellipse cx="240" cy="175" rx="72" ry="52" fill="#4B6E5E"/>
  <ellipse cx="240" cy="175" rx="22" ry="42" fill="#231F20"/>
  <circle cx="222" cy="155" r="10" fill="#FFFFFF" opacity="0.9"/>
  <path d="M170 198 Q185 218 240 226 Q295 220 310 195" fill="none" stroke="#E87A5D" stroke-width="6" opacity="0.6" stroke-linecap="round"/>
  <path d="M180 212 Q165 255 178 282" fill="none" stroke="#8FB8C9" stroke-width="8" opacity="0.55" stroke-linecap="round"/>
  <rect x="20" y="20" width="175" height="34" rx="17" fill="#E5A93B" opacity="0.95"/>
  <text x="107" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#231F20" text-anchor="middle">BEFORE · WATERY EYE</text>
</svg>`);

const SAMPLE_EYE_AFTER = svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F2F7F4"/>
  <ellipse cx="240" cy="175" rx="165" ry="125" fill="#F7E7D5"/>
  <ellipse cx="240" cy="175" rx="74" ry="58" fill="#4B6E5E"/>
  <ellipse cx="240" cy="175" rx="20" ry="46" fill="#231F20"/>
  <circle cx="220" cy="152" r="12" fill="#FFFFFF" opacity="0.95"/>
  <circle cx="262" cy="192" r="5" fill="#FFFFFF" opacity="0.7"/>
  <rect x="285" y="20" width="175" height="34" rx="17" fill="#5B8C7A" opacity="0.95"/>
  <text x="372" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">AFTER · BRIGHT &amp; CLEAR</text>
</svg>`);

export const SAMPLE_MOCHI_ID = 'sample-mochi-cat';

export interface SamplePetBundle {
  pet: Pet;
  weights: WeightLog[];
  careEvents: CareEvent[];
  healthLogs: HealthLog[];
}

export function createMochiSampleBundle(): SamplePetBundle {
  const dob = new Date();
  dob.setFullYear(dob.getFullYear() - 3);
  dob.setMonth(dob.getMonth() - 4);
  const nowIso = new Date().toISOString();

  const pet: Pet = {
    id: SAMPLE_MOCHI_ID,
    name: 'Mochi',
    species: 'Cat',
    breed: 'Cream Ragdoll-Calico Mix',
    dob: dob.toISOString(),
    microchip_id: '985-112-0048-9271',
    target_weight_min_kg: 3.9,
    target_weight_max_kg: 4.5,
    avatar_url: null, // Uses inline cat portrait SVG automatically
    created_at: nowIso,
    updated_at: nowIso,
  };

  const weightPoints: Array<{ daysAgo: number; weight: number; note: string }> = [
    { daysAgo: 175, weight: 4.32, note: 'Annual baseline weigh-in' },
    { daysAgo: 158, weight: 4.35, note: 'Morning before breakfast' },
    { daysAgo: 140, weight: 4.38, note: 'Healthy appetite' },
    { daysAgo: 122, weight: 4.41, note: 'After dental cleaning' },
    { daysAgo: 105, weight: 4.39, note: 'Steady energy & play' },
    { daysAgo: 88, weight: 4.37, note: 'Post-grooming weigh-in' },
    { daysAgo: 70, weight: 4.4, note: 'Started salmon wet food' },
    { daysAgo: 52, weight: 4.36, note: 'Normal hydration' },
    { daysAgo: 28, weight: 4.35, note: '30-day check' },
    { daysAgo: 21, weight: 4.31, note: 'Slightly pickier with dry kibble' },
    { daysAgo: 14, weight: 4.24, note: 'Slept more this week' },
    { daysAgo: 7, weight: 4.14, note: 'Noticeable slimming around waist' },
    { daysAgo: 1, weight: 4.02, note: 'Morning weigh-in (monitor intake)' },
  ];

  const weights: WeightLog[] = weightPoints.map((wp, idx) => ({
    id: `sample-w-${idx}`,
    pet_id: SAMPLE_MOCHI_ID,
    recorded_at: daysAgoIso(wp.daysAgo, 9),
    weight_kg: wp.weight,
    note: wp.note,
  }));

  const careEvents: CareEvent[] = [
    {
      id: 'sample-c-3',
      pet_id: SAMPLE_MOCHI_ID,
      category: 'DEWORMING',
      title: 'Broad-Spectrum Dewormer',
      date_given: daysAgoIso(95),
      next_due_date: daysAgoIso(5),
      clinic_name: 'Home Preventive',
      notes: 'Drontal oral tablet (weight-adjusted 4 kg dose)',
    },
    {
      id: 'sample-c-1',
      pet_id: SAMPLE_MOCHI_ID,
      category: 'VACCINE',
      title: 'FVRCP Core Booster',
      date_given: daysAgoIso(355),
      next_due_date: daysFromNowIso(10),
      clinic_name: 'Cedar Grove Feline Clinic',
      notes: '3-in-1 feline viral rhinotracheitis, calicivirus & panleukopenia',
    },
    {
      id: 'sample-c-4',
      pet_id: SAMPLE_MOCHI_ID,
      category: 'FLEA_TICK',
      title: 'Revolution Plus Topical',
      date_given: daysAgoIso(12),
      next_due_date: daysFromNowIso(18),
      clinic_name: 'Home Preventive',
      notes: 'Applied cleanly between shoulder blades; no skin reaction',
    },
    {
      id: 'sample-c-2',
      pet_id: SAMPLE_MOCHI_ID,
      category: 'VACCINE',
      title: 'Rabies 1-Year Booster',
      date_given: daysAgoIso(125),
      next_due_date: daysFromNowIso(240),
      clinic_name: 'Cedar Grove Feline Clinic',
      notes: 'PureVax non-adjuvanted feline rabies vaccine',
    },
    {
      id: 'sample-c-5',
      pet_id: SAMPLE_MOCHI_ID,
      category: 'VET_VISIT',
      title: 'Annual Wellness & Dental Check',
      date_given: daysAgoIso(62),
      next_due_date: daysFromNowIso(303),
      clinic_name: 'Dr. Lin · Cedar Grove Feline Clinic',
      notes: 'Teeth grade 0/1, heart & lungs clear, coat glossy',
    },
  ];

  const healthLogs: HealthLog[] = [
    {
      id: 'sample-h-ear-after',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'SYMPTOM',
      title: 'Right Ear Pinna Follow-Up (Day 7)',
      dosage_or_detail: 'Redness completely resolved; calm healthy skin',
      frequency: null,
      is_active_med: false,
      photo_url: SAMPLE_EAR_AFTER,
      logged_at: daysAgoIso(1, 16),
      doses: [],
    },
    {
      id: 'sample-h-diet-2',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'DIET',
      title: 'Freeze-Dried Minnow Toppers',
      dosage_or_detail: '2 whole minnows after evening coat brushing',
      frequency: null,
      is_active_med: false,
      photo_url: null,
      logged_at: daysAgoIso(2, 19),
      doses: [],
    },
    {
      id: 'sample-h-diet-1',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'DIET',
      title: 'Salmon & Pumpkin Sensitive Wet Food',
      dosage_or_detail: '85g can AM + PM with 1 tbsp warm filtered water',
      frequency: null,
      is_active_med: false,
      photo_url: null,
      logged_at: daysAgoIso(4, 9),
      doses: [],
    },
    {
      id: 'sample-h-eye-after',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'SYMPTOM',
      title: 'Left Eye Clarity Check',
      dosage_or_detail: 'Bright, clear sclera and zero discharge',
      frequency: null,
      is_active_med: false,
      photo_url: SAMPLE_EYE_AFTER,
      logged_at: daysAgoIso(5, 11),
      doses: [],
    },
    {
      id: 'sample-h-ear-before',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'SYMPTOM',
      title: 'Right Ear Pinna Irritation (Day 1)',
      dosage_or_detail: 'Mild pink redness & occasional head tilt after scratching',
      frequency: null,
      is_active_med: false,
      photo_url: SAMPLE_EAR_BEFORE,
      logged_at: daysAgoIso(8, 17),
      doses: [],
    },
    {
      id: 'sample-h-med-past',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'MEDICATION',
      title: 'Soothing Otic Ear Drops',
      dosage_or_detail: '2 drops, right ear — 7-day course completed',
      frequency: 'Completed',
      is_active_med: false,
      photo_url: null,
      logged_at: daysAgoIso(8, 18),
      doses: [],
    },
    {
      id: 'sample-h-med-2',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'MEDICATION',
      title: 'L-Lysine Immune Chews',
      dosage_or_detail: '1 soft chew (250 mg)',
      frequency: 'Twice daily',
      is_active_med: true,
      photo_url: null,
      logged_at: daysAgoIso(10),
      doses: [
        { id: 'sample-d-4', health_log_id: 'sample-h-med-2', administered_at: daysAgoIso(1, 20), status: 'GIVEN' },
        { id: 'sample-d-5', health_log_id: 'sample-h-med-2', administered_at: daysAgoIso(1, 9), status: 'GIVEN' },
        { id: 'sample-d-6', health_log_id: 'sample-h-med-2', administered_at: daysAgoIso(2, 9), status: 'GIVEN' },
      ],
    },
    {
      id: 'sample-h-med-1',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'MEDICATION',
      title: 'Hairball Remedy Gel',
      dosage_or_detail: '2 cm ribbon (~1.5 g) on paw',
      frequency: 'Once daily',
      is_active_med: true,
      photo_url: null,
      logged_at: daysAgoIso(14),
      doses: [
        { id: 'sample-d-1', health_log_id: 'sample-h-med-1', administered_at: daysAgoIso(1, 8), status: 'GIVEN' },
        { id: 'sample-d-2', health_log_id: 'sample-h-med-1', administered_at: daysAgoIso(2, 8), status: 'GIVEN' },
        { id: 'sample-d-3', health_log_id: 'sample-h-med-1', administered_at: daysAgoIso(3, 8), status: 'GIVEN' },
      ],
    },
    {
      id: 'sample-h-eye-before',
      pet_id: SAMPLE_MOCHI_ID,
      log_type: 'SYMPTOM',
      title: 'Mild Left Eye Tearfulness',
      dosage_or_detail: 'Slight clear epiphora in the morning; no squinting',
      frequency: null,
      is_active_med: false,
      photo_url: SAMPLE_EYE_BEFORE,
      logged_at: daysAgoIso(14, 10),
      doses: [],
    },
  ];

  return { pet, weights, careEvents, healthLogs };
}
