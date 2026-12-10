import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../uploads');

function daysAgo(days: number, hour = 10): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

function daysFromNow(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(12, 0, 0, 0);
  return d;
}

function writeSeedSvgAssets() {
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const mochiPortrait = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">
  <defs>
    <radialGradient id="bg" cx="50%" cy="45%" r="60%">
      <stop offset="0%" stop-color="#FFFDF9"/>
      <stop offset="100%" stop-color="#F2E6D6"/>
    </radialGradient>
    <linearGradient id="fur" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFF8EE"/>
      <stop offset="100%" stop-color="#F0DEC8"/>
    </linearGradient>
  </defs>
  <rect width="320" height="320" fill="url(#bg)"/>
  <circle cx="160" cy="295" r="110" fill="#E8D3BA"/>
  <!-- Left & Right Ears -->
  <path d="M72 135 L58 48 L128 88 Z" fill="#D99B72"/>
  <path d="M80 124 L70 64 L118 92 Z" fill="#F6C3B3"/>
  <path d="M248 135 L262 48 L192 88 Z" fill="#5D514B"/>
  <path d="M240 124 L250 64 L202 92 Z" fill="#F6C3B3"/>
  <!-- Head -->
  <ellipse cx="160" cy="168" rx="94" ry="82" fill="url(#fur)"/>
  <!-- Calico Patches -->
  <path d="M75 135 Q102 88 148 92 Q125 138 82 152 Z" fill="#E2A478" opacity="0.88"/>
  <path d="M245 135 Q218 88 175 94 Q198 135 238 152 Z" fill="#685A52" opacity="0.85"/>
  <!-- Eyes -->
  <ellipse cx="122" cy="162" rx="15" ry="17" fill="#4B6E5E"/>
  <ellipse cx="198" cy="162" rx="15" ry="17" fill="#4B6E5E"/>
  <ellipse cx="122" cy="163" rx="6" ry="12" fill="#231F20"/>
  <ellipse cx="198" cy="163" rx="6" ry="12" fill="#231F20"/>
  <circle cx="117" cy="156" r="4" fill="#FFFFFF"/>
  <circle cx="193" cy="156" r="4" fill="#FFFFFF"/>
  <!-- Nose & Mouth -->
  <path d="M151 186 Q160 182 169 186 L160 196 Z" fill="#E87A5D"/>
  <path d="M160 196 Q150 207 141 201" fill="none" stroke="#6B625B" stroke-width="3" stroke-linecap="round"/>
  <path d="M160 196 Q170 207 179 201" fill="none" stroke="#6B625B" stroke-width="3" stroke-linecap="round"/>
  <!-- Cheeks -->
  <ellipse cx="98" cy="186" rx="12" ry="7" fill="#E87A5D" opacity="0.22"/>
  <ellipse cx="222" cy="186" rx="12" ry="7" fill="#E87A5D" opacity="0.22"/>
  <!-- Whiskers -->
  <g stroke="#8E8178" stroke-width="2" stroke-linecap="round" opacity="0.75">
    <line x1="98" y1="186" x2="42" y2="176"/>
    <line x1="96" y1="194" x2="38" y2="196"/>
    <line x1="100" y1="202" x2="46" y2="214"/>
    <line x1="222" y1="186" x2="278" y2="176"/>
    <line x1="224" y1="194" x2="282" y2="196"/>
    <line x1="220" y1="202" x2="274" y2="214"/>
  </g>
</svg>`;

  const earBefore = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F7EFE5"/>
  <path d="M130 290 L110 85 Q120 45 160 65 L325 185 Q355 215 330 290 Z" fill="#F3DFC8" stroke="#D2B495" stroke-width="4"/>
  <path d="M150 265 L140 112 Q148 92 172 104 L290 192 Q305 215 290 265 Z" fill="#F7CEC4"/>
  <!-- Mild Irritation Patch -->
  <ellipse cx="205" cy="175" rx="44" ry="30" fill="#D64545" opacity="0.34"/>
  <ellipse cx="205" cy="175" rx="24" ry="16" fill="#E87A5D" opacity="0.55"/>
  <circle cx="195" cy="168" r="5" fill="#D64545" opacity="0.65"/>
  <circle cx="218" cy="182" r="4" fill="#D64545" opacity="0.65"/>
  <rect x="20" y="20" width="175" height="34" rx="17" fill="#231F20" opacity="0.78"/>
  <text x="107" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#FAF6F0" text-anchor="middle">DAY 1 · MILD REDNESS</text>
</svg>`;

  const earAfter = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F3F7F4"/>
  <path d="M130 290 L110 85 Q120 45 160 65 L325 185 Q355 215 330 290 Z" fill="#F3DFC8" stroke="#D2B495" stroke-width="4"/>
  <path d="M150 265 L140 112 Q148 92 172 104 L290 192 Q305 215 290 265 Z" fill="#F9DDD7"/>
  <!-- Healthy Clear Skin -->
  <ellipse cx="205" cy="175" rx="40" ry="26" fill="#5B8C7A" opacity="0.1"/>
  <rect x="20" y="20" width="185" height="34" rx="17" fill="#5B8C7A" opacity="0.92"/>
  <text x="112" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">DAY 7 · SKIN CLEAR</text>
</svg>`;

  const eyeBefore = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F8EFE6"/>
  <ellipse cx="240" cy="175" rx="165" ry="125" fill="#F7E7D5"/>
  <ellipse cx="240" cy="175" rx="72" ry="52" fill="#4B6E5E"/>
  <ellipse cx="240" cy="175" rx="22" ry="42" fill="#231F20"/>
  <circle cx="222" cy="155" r="10" fill="#FFFFFF" opacity="0.9"/>
  <!-- Mild watery tear track & slight redness -->
  <path d="M170 198 Q185 218 240 226 Q295 220 310 195" fill="none" stroke="#E87A5D" stroke-width="6" opacity="0.6" stroke-linecap="round"/>
  <path d="M180 212 Q165 255 178 282" fill="none" stroke="#8FB8C9" stroke-width="8" opacity="0.55" stroke-linecap="round"/>
  <rect x="20" y="20" width="175" height="34" rx="17" fill="#E5A93B" opacity="0.95"/>
  <text x="107" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#231F20" text-anchor="middle">BEFORE · WATERY EYE</text>
</svg>`;

  const eyeAfter = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340">
  <rect width="480" height="340" fill="#F2F7F4"/>
  <ellipse cx="240" cy="175" rx="165" ry="125" fill="#F7E7D5"/>
  <ellipse cx="240" cy="175" rx="74" ry="58" fill="#4B6E5E"/>
  <ellipse cx="240" cy="175" rx="20" ry="46" fill="#231F20"/>
  <circle cx="220" cy="152" r="12" fill="#FFFFFF" opacity="0.95"/>
  <circle cx="262" cy="192" r="5" fill="#FFFFFF" opacity="0.7"/>
  <rect x="20" y="20" width="175" height="34" rx="17" fill="#5B8C7A" opacity="0.95"/>
  <text x="107" y="42" font-family="sans-serif" font-size="14" font-weight="600" fill="#FFFFFF" text-anchor="middle">AFTER · BRIGHT &amp; CLEAR</text>
</svg>`;

  fs.writeFileSync(path.join(UPLOADS_DIR, 'mochi-portrait.svg'), mochiPortrait);
  fs.writeFileSync(path.join(UPLOADS_DIR, 'symptom-ear-before.svg'), earBefore);
  fs.writeFileSync(path.join(UPLOADS_DIR, 'symptom-ear-after.svg'), earAfter);
  fs.writeFileSync(path.join(UPLOADS_DIR, 'symptom-eye-before.svg'), eyeBefore);
  fs.writeFileSync(path.join(UPLOADS_DIR, 'symptom-eye-after.svg'), eyeAfter);
}

async function main() {
  writeSeedSvgAssets();

  await prisma.medicationDose.deleteMany();
  await prisma.healthLog.deleteMany();
  await prisma.careEvent.deleteMany();
  await prisma.weightLog.deleteMany();
  await prisma.pet.deleteMany();

  const dob = new Date();
  dob.setFullYear(dob.getFullYear() - 3);
  dob.setMonth(dob.getMonth() - 4);

  const mochi = await prisma.pet.create({
    data: {
      name: 'Mochi',
      species: 'cat',
      breed: 'Cream Ragdoll-Calico Mix',
      dob,
      microchip_id: '985-112-0048-9271',
      target_weight_min_kg: 3.9,
      target_weight_max_kg: 4.5,
      avatar_url: '/uploads/mochi-portrait.svg',
    },
  });

  // 6 months of weight logs: steady around ~4.35 kg, then a recent >=5% drift to 4.02 kg
  const weightPoints: Array<{ daysAgo: number; weight: number; note?: string }> = [
    { daysAgo: 175, weight: 4.32, note: 'Annual baseline weigh-in' },
    { daysAgo: 158, weight: 4.35, note: 'Morning before breakfast' },
    { daysAgo: 140, weight: 4.38, note: 'Healthy appetite' },
    { daysAgo: 122, weight: 4.41, note: 'After dental cleaning' },
    { daysAgo: 105, weight: 4.39, note: 'Steady energy & play' },
    { daysAgo: 88, weight: 4.37, note: 'Post-grooming weigh-in' },
    { daysAgo: 70, weight: 4.40, note: 'Started salmon wet food' },
    { daysAgo: 52, weight: 4.36, note: 'Normal hydration' },
    { daysAgo: 28, weight: 4.35, note: '30-day check' },
    { daysAgo: 21, weight: 4.31, note: 'Slightly pickier with dry kibble' },
    { daysAgo: 14, weight: 4.24, note: 'Slept more this week' },
    { daysAgo: 7, weight: 4.14, note: 'Noticeable slimming around waist' },
    { daysAgo: 1, weight: 4.02, note: 'Morning weigh-in (monitor intake)' },
  ];

  await prisma.weightLog.createMany({
    data: weightPoints.map((wp) => ({
      pet_id: mochi.id,
      recorded_at: daysAgo(wp.daysAgo, 9),
      weight_kg: wp.weight,
      note: wp.note ?? null,
    })),
  });

  await prisma.careEvent.createMany({
    data: [
      {
        pet_id: mochi.id,
        category: 'VACCINE',
        title: 'FVRCP Core Booster',
        date_given: daysAgo(355),
        next_due_date: daysFromNow(10),
        clinic_name: 'Cedar Grove Feline Clinic',
        notes: '3-in-1 feline viral rhinotracheitis, calicivirus & panleukopenia',
      },
      {
        pet_id: mochi.id,
        category: 'VACCINE',
        title: 'Rabies 1-Year Booster',
        date_given: daysAgo(125),
        next_due_date: daysFromNow(240),
        clinic_name: 'Cedar Grove Feline Clinic',
        notes: 'PureVax non-adjuvanted feline rabies vaccine',
      },
      {
        pet_id: mochi.id,
        category: 'DEWORMING',
        title: 'Broad-Spectrum Dewormer',
        date_given: daysAgo(95),
        next_due_date: daysAgo(5),
        clinic_name: 'Home Preventive',
        notes: 'Drontal oral tablet (weight-adjusted 4 kg dose)',
      },
      {
        pet_id: mochi.id,
        category: 'FLEA_TICK',
        title: 'Revolution Plus Topical',
        date_given: daysAgo(12),
        next_due_date: daysFromNow(18),
        clinic_name: 'Home Preventive',
        notes: 'Applied cleanly between shoulder blades; no skin reaction',
      },
      {
        pet_id: mochi.id,
        category: 'VET_VISIT',
        title: 'Annual Wellness & Dental Check',
        date_given: daysAgo(62),
        next_due_date: daysFromNow(303),
        clinic_name: 'Dr. Lin · Cedar Grove Feline Clinic',
        notes: 'Teeth grade 0/1, heart & lungs clear, coat glossy',
      },
    ],
  });

  const hairballGel = await prisma.healthLog.create({
    data: {
      pet_id: mochi.id,
      log_type: 'MEDICATION',
      title: 'Hairball Remedy Gel',
      dosage_or_detail: '2 cm ribbon (~1.5 g) on paw',
      frequency: 'Once daily',
      is_active_med: true,
      logged_at: daysAgo(14),
    },
  });

  const lysineChews = await prisma.healthLog.create({
    data: {
      pet_id: mochi.id,
      log_type: 'MEDICATION',
      title: 'L-Lysine Immune Chews',
      dosage_or_detail: '1 soft chew (250 mg)',
      frequency: 'Twice daily',
      is_active_med: true,
      logged_at: daysAgo(10),
    },
  });

  await prisma.medicationDose.createMany({
    data: [
      { health_log_id: hairballGel.id, administered_at: daysAgo(3, 8), status: 'GIVEN' },
      { health_log_id: hairballGel.id, administered_at: daysAgo(2, 8), status: 'GIVEN' },
      { health_log_id: hairballGel.id, administered_at: daysAgo(1, 8), status: 'GIVEN' },
      { health_log_id: lysineChews.id, administered_at: daysAgo(2, 9), status: 'GIVEN' },
      { health_log_id: lysineChews.id, administered_at: daysAgo(1, 9), status: 'GIVEN' },
      { health_log_id: lysineChews.id, administered_at: daysAgo(1, 20), status: 'GIVEN' },
    ],
  });

  await prisma.healthLog.createMany({
    data: [
      {
        pet_id: mochi.id,
        log_type: 'MEDICATION',
        title: 'Soothing Otic Ear Drops',
        dosage_or_detail: '2 drops, right ear — 7-day course completed',
        frequency: 'Completed',
        is_active_med: false,
        logged_at: daysAgo(8, 18),
      },
      {
        pet_id: mochi.id,
        log_type: 'SYMPTOM',
        title: 'Right Ear Pinna Irritation (Day 1)',
        dosage_or_detail: 'Mild pink redness & occasional head tilt after scratching',
        photo_url: '/uploads/symptom-ear-before.svg',
        logged_at: daysAgo(8, 17),
      },
      {
        pet_id: mochi.id,
        log_type: 'SYMPTOM',
        title: 'Right Ear Pinna Follow-Up (Day 7)',
        dosage_or_detail: 'Redness completely resolved; calm healthy skin',
        photo_url: '/uploads/symptom-ear-after.svg',
        logged_at: daysAgo(1, 16),
      },
      {
        pet_id: mochi.id,
        log_type: 'SYMPTOM',
        title: 'Mild Left Eye Tearfulness',
        dosage_or_detail: 'Slight clear epiphora in the morning; no squinting',
        photo_url: '/uploads/symptom-eye-before.svg',
        logged_at: daysAgo(14, 10),
      },
      {
        pet_id: mochi.id,
        log_type: 'SYMPTOM',
        title: 'Left Eye Clarity Check',
        dosage_or_detail: 'Bright, clear sclera and zero discharge',
        photo_url: '/uploads/symptom-eye-after.svg',
        logged_at: daysAgo(5, 11),
      },
      {
        pet_id: mochi.id,
        log_type: 'DIET',
        title: 'Salmon & Pumpkin Sensitive Wet Food',
        dosage_or_detail: '85g can AM + PM with 1 tbsp warm filtered water',
        logged_at: daysAgo(4, 9),
      },
      {
        pet_id: mochi.id,
        log_type: 'DIET',
        title: 'Freeze-Dried Minnow Toppers',
        dosage_or_detail: '2 whole minnows after evening coat brushing',
        logged_at: daysAgo(2, 19),
      },
    ],
  });

  console.log('🐾 Seeded VelvetPaw database with Mochi and 6 months of care records!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
