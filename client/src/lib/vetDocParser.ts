import type { CareCategory, DocumentCategory, HealthLogType } from '../types';

export interface ParsedWeightDraft {
  id: string;
  selected: boolean;
  weight_kg: number;
  recorded_at: string;
  note: string;
}

export interface ParsedCareDraft {
  id: string;
  selected: boolean;
  category: CareCategory;
  title: string;
  date_given: string;
  next_due_date: string | null;
  clinic_name: string | null;
  notes: string | null;
}

export interface ParsedHealthDraft {
  id: string;
  selected: boolean;
  log_type: HealthLogType;
  title: string;
  dosage_or_detail: string | null;
  frequency: string | null;
  is_active_med: boolean;
  attach_doc_photo: boolean;
}

export interface ParsedVetDocument {
  docCategory: DocumentCategory;
  microchipId: string | null;
  weights: ParsedWeightDraft[];
  careEvents: ParsedCareDraft[];
  healthLogs: ParsedHealthDraft[];
}

function makeDraftId(prefix: string, idx: number) {
  return `${prefix}-${Date.now()}-${idx}`;
}

function parseDateMatch(raw: string): string | null {
  const cleaned = raw.trim();
  const parsed = Date.parse(cleaned);
  if (!Number.isNaN(parsed)) {
    const d = new Date(parsed);
    d.setHours(12, 0, 0, 0);
    return d.toISOString();
  }
  return null;
}

function extractDatesFromLine(line: string): string[] {
  const patterns = [
    /\b\d{4}[-/]\d{1,2}[-/]\d{1,2}\b/g,
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}\b/gi,
    /\b\d{1,2}[-/]\d{1,2}[-/]\d{2,4}\b/g,
  ];
  const found: string[] = [];
  for (const pat of patterns) {
    const matches = line.match(pat);
    if (matches) {
      for (const m of matches) {
        const iso = parseDateMatch(m);
        if (iso) found.push(iso);
      }
    }
  }
  return found;
}

function addDays(baseIso: string, days: number): string {
  const d = new Date(baseIso);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function normalizeFrequency(text: string): string | null {
  const lower = text.toLowerCase();
  if (/\b(bid|twice\s+daily|2x\s*daily|q12h|every\s*12\s*h)\b/.test(lower)) return 'Twice daily';
  if (/\b(tid|three\s+times\s+daily|3x\s*daily|q8h)\b/.test(lower)) return 'Three times daily';
  if (/\b(sid|once\s+daily|1x\s*daily|daily|every\s*24\s*h|q24h)\b/.test(lower)) return 'Once daily';
  if (/\b(weekly|once\s+a\s+week)\b/.test(lower)) return 'Once weekly';
  if (/\b(monthly|every\s+month)\b/.test(lower)) return 'Monthly';
  return null;
}

export function parseVetDocumentText(rawText: string, fileName = ''): ParsedVetDocument {
  const combined = `${rawText}\n${fileName ? `Filename: ${fileName}` : ''}`;
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const lowerAll = combined.toLowerCase();
  let docCategory: DocumentCategory = 'OTHER';
  if (/(vaccine|vaccination|rabies|fvrcp|dhpp|dapp|bordetella|immunization)/.test(lowerAll)) {
    docCategory = 'VACCINE_CARD';
  } else if (/(rx|prescription|dosage|mg|ml|twice daily|once daily|drops|tablet|capsule|refill)/.test(lowerAll)) {
    docCategory = 'PRESCRIPTION';
  } else if (/(clinic|veterinary|exam|wellness|checkup|diagnosis|weight|soap)/.test(lowerAll)) {
    docCategory = 'VET_REPORT';
  }

  // Detect Clinic Name across document
  let clinicName: string | null = null;
  for (const line of lines) {
    const clinicMatch = line.match(
      /(?:clinic|hospital|veterinary|vet|dr\.?)\s*[:\-]?\s*([A-Z][A-Za-z0-9\s&'.-]{3,45})/i
    );
    if (clinicMatch && /(clinic|hospital|vet|animal|feline|pet|dr\.)/i.test(clinicMatch[0])) {
      clinicName = clinicMatch[0].replace(/^(clinic|hospital)\s*[:\-]\s*/i, '').trim();
      break;
    }
  }

  // Detect Microchip ID
  let microchipId: string | null = null;
  const chipMatch = rawText.match(/(?:microchip|chip(?:\s*id)?)\s*[:#\-]?\s*([0-9\-]{9,20})/i);
  if (chipMatch) {
    microchipId = chipMatch[1].trim();
  } else {
    const isoChip = rawText.match(/\b(9\d{2}[-\s]?\d{3}[-\s]?\d{4}[-\s]?\d{4,5})\b/);
    if (isoChip) microchipId = isoChip[1].trim();
  }

  const weights: ParsedWeightDraft[] = [];
  const careEvents: ParsedCareDraft[] = [];
  const healthLogs: ParsedHealthDraft[] = [];
  const seenCareTitles = new Set<string>();
  const seenMedTitles = new Set<string>();

  const todayIso = new Date().toISOString();

  lines.forEach((line, idx) => {
    const lower = line.toLowerCase();
    const dates = extractDatesFromLine(line);
    const primaryDate = dates[0] ?? todayIso;

    // 1) Weight extraction (kg or lbs)
    const kgMatch = line.match(/(?:weight|wt|body\s*weight)?\s*[:\-]?\s*(\d{1,3}(?:\.\d{1,2})?)\s*kg\b/i);
    const lbMatch = line.match(/(?:weight|wt|body\s*weight)?\s*[:\-]?\s*(\d{1,3}(?:\.\d{1,2})?)\s*(?:lbs?|pounds?)\b/i);
    if (kgMatch) {
      const val = Number.parseFloat(kgMatch[1]);
      if (val > 0.05 && val < 120) {
        weights.push({
          id: makeDraftId('wt', idx),
          selected: true,
          weight_kg: Number(val.toFixed(2)),
          recorded_at: primaryDate,
          note: `Scanned from ${fileName || 'vet document'}`,
        });
      }
    } else if (lbMatch) {
      const lbs = Number.parseFloat(lbMatch[1]);
      const kg = lbs * 0.453592;
      if (kg > 0.05 && kg < 120) {
        weights.push({
          id: makeDraftId('wt', idx),
          selected: true,
          weight_kg: Number(kg.toFixed(2)),
          recorded_at: primaryDate,
          note: `Scanned (${lbs} lbs) from ${fileName || 'vet document'}`,
        });
      }
    }

    // 2) Preventive Care & Vaccines
    const careRules: Array<{
      pattern: RegExp;
      category: CareCategory;
      defaultTitle: string;
      defaultDays: number;
    }> = [
      { pattern: /\b(rabies)\b/i, category: 'VACCINE', defaultTitle: 'Rabies Vaccine', defaultDays: 365 },
      { pattern: /\b(fvrcp|feline\s+distemper)\b/i, category: 'VACCINE', defaultTitle: 'FVRCP Core Vaccine', defaultDays: 365 },
      { pattern: /\b(dhpp|dapp|da2pp|parvo|distemper)\b/i, category: 'VACCINE', defaultTitle: 'DHPP Core Vaccine', defaultDays: 365 },
      { pattern: /\b(bordetella|kennel\s+cough)\b/i, category: 'VACCINE', defaultTitle: 'Bordetella Vaccine', defaultDays: 365 },
      { pattern: /\b(felv|leukemia|leptospirosis|lepto|lyme|vaccine|booster)\b/i, category: 'VACCINE', defaultTitle: 'Preventive Vaccine Booster', defaultDays: 365 },
      { pattern: /\b(deworm|drontal|panacur|milbemax|pyrantel|praziquantel)\b/i, category: 'DEWORMING', defaultTitle: 'Broad-Spectrum Dewormer', defaultDays: 90 },
      { pattern: /\b(flea|tick|revolution|bravecto|nexgard|simparica|frontline|advantage|seresto)\b/i, category: 'FLEA_TICK', defaultTitle: 'Flea & Tick Preventive', defaultDays: 30 },
      { pattern: /\b(annual\s+exam|wellness\s+exam|vet\s+checkup|dental\s+exam|physical\s+exam)\b/i, category: 'VET_VISIT', defaultTitle: 'Wellness & Vet Exam', defaultDays: 365 },
    ];

    for (const rule of careRules) {
      if (rule.pattern.test(line)) {
        // Extract clean title up to colon/date if descriptive
        const cleanSegment = line
          .replace(/^(vaccine|immunization|care|preventive)\s*[:\-]\s*/i, '')
          .split(/\s*(?:\||given|date|next|due|exp|@)\s*/i)[0]
          .replace(/[\s\-:—]+$/, '')
          .trim();
        const title =
          cleanSegment.length >= 4 && cleanSegment.length <= 52 ? cleanSegment : rule.defaultTitle;

        if (!seenCareTitles.has(title.toLowerCase())) {
          seenCareTitles.add(title.toLowerCase());
          let givenDate = primaryDate;
          let nextDue: string | null = dates[1] ?? addDays(givenDate, rule.defaultDays);
          if (/\bdue\b/i.test(line) && dates.length === 1 && !/\bgiven\b/i.test(line)) {
            nextDue = dates[0];
            givenDate = todayIso;
          }

          careEvents.push({
            id: makeDraftId('care', idx),
            selected: true,
            category: rule.category,
            title,
            date_given: givenDate,
            next_due_date: nextDue,
            clinic_name: clinicName,
            notes: line.length > title.length ? line : `Scanned from ${fileName || 'document'}`,
          });
        }
        break;
      }
    }

    // 3) Medications / Prescriptions
    const isCareLine = careEvents.some((c) => c.notes === line || c.title === line);
    const hasMedSignal =
      /(?:^rx\b|medication|prescri|dosage|tablet|capsule|drops|syrup|ointment|gel|chew|antibiotic|steroid|\d+\s*(?:mg|ml|mcg|iu|drops?|tabs?)\b|once\s+daily|twice\s+daily|\bbid\b|\bsid\b|\bq12h\b)/i.test(
        line
      );

    if (hasMedSignal && !isCareLine) {
      const cleanedMed = line.replace(/^(?:rx|medication|med|prescribed)\s*[:\-]\s*/i, '').trim();
      const titlePart = cleanedMed.split(/\s*(?:-|—|,|\(|:)\s*/)[0].trim();
      const title = titlePart.length >= 3 ? titlePart.slice(0, 56) : cleanedMed.slice(0, 56);
      if (title && !seenMedTitles.has(title.toLowerCase())) {
        seenMedTitles.add(title.toLowerCase());
        const freq = normalizeFrequency(line) ?? 'As directed';
        healthLogs.push({
          id: makeDraftId('med', idx),
          selected: true,
          log_type: 'MEDICATION',
          title,
          dosage_or_detail: cleanedMed,
          frequency: freq,
          is_active_med: true,
          attach_doc_photo: false,
        });
      }
      return;
    }

    // 4) Symptoms / Observations
    const hasSymptomSignal =
      /(symptom|diagnosis|finding|assessment|irritation|redness|inflammation|rash|itch|ear\s+infection|otitis|eye\s+discharge|conjunctivitis|sneez|cough|letharg|vomit|diarrhea)/i.test(
        lower
      );
    if (hasSymptomSignal) {
      const cleanedSym = line.replace(/^(?:symptom|diagnosis|finding|assessment|note)\s*[:\-]\s*/i, '').trim();
      const title = cleanedSym.split(/\s*(?:-|—|:)\s*/)[0].trim().slice(0, 56) || 'Clinical Observation';
      healthLogs.push({
        id: makeDraftId('sym', idx),
        selected: true,
        log_type: 'SYMPTOM',
        title,
        dosage_or_detail: cleanedSym,
        frequency: null,
        is_active_med: false,
        attach_doc_photo: true,
      });
      return;
    }

    // 5) Diet / Nutrition
    const hasDietSignal = /(diet|nutrition|feed|kibble|wet\s+food|canned\s+food|treats|hydration|kcal)/i.test(lower);
    if (hasDietSignal && !kgMatch && !lbMatch) {
      const cleanedDiet = line.replace(/^(?:diet|nutrition|food)\s*[:\-]\s*/i, '').trim();
      const title = cleanedDiet.split(/\s*(?:-|—|:)\s*/)[0].trim().slice(0, 56) || 'Diet Plan';
      healthLogs.push({
        id: makeDraftId('diet', idx),
        selected: true,
        log_type: 'DIET',
        title,
        dosage_or_detail: cleanedDiet,
        frequency: null,
        is_active_med: false,
        attach_doc_photo: false,
      });
    }
  });

  return {
    docCategory,
    microchipId,
    weights,
    careEvents,
    healthLogs,
  };
}

/** Extract text from .txt, simple .pdf streams, or image files via lazy-loaded Tesseract.js OCR */
export async function extractTextFromFile(
  file: File,
  onProgress?: (pct: number, status: string) => void
): Promise<{ text: string; usedOcr: boolean; ocrWarning?: string }> {
  const nameLower = file.name.toLowerCase();

  // Plain text / markdown / csv
  if (file.type.startsWith('text/') || /\.(txt|md|csv|json)$/i.test(nameLower)) {
    onProgress?.(100, 'Text read cleanly');
    const text = await file.text();
    return { text, usedOcr: false };
  }

  // Basic PDF text stream extraction
  if (file.type === 'application/pdf' || nameLower.endsWith('.pdf')) {
    onProgress?.(45, 'Reading PDF document text...');
    const buf = await file.arrayBuffer();
    const raw = new TextDecoder('latin1').decode(buf);
    const matches = raw.match(/\(([^()\\]{3,120})\)/g) ?? [];
    const extracted = matches
      .map((m) => m.slice(1, -1).replace(/[^\x20-\x7E]/g, ' ').trim())
      .filter((s) => /[a-zA-Z]{2,}/.test(s))
      .join('\n');
    onProgress?.(100, 'PDF text extracted');
    if (extracted.trim().length > 12) {
      return { text: extracted, usedOcr: false };
    }
    return {
      text: '',
      usedOcr: false,
      ocrWarning:
        'This PDF appears to be scanned/compressed. Paste key lines below or upload a photo/screenshot of the page to OCR it.',
    };
  }

  // Image OCR via lazy-loaded Tesseract.js
  if (file.type.startsWith('image/')) {
    try {
      onProgress?.(12, 'Starting OCR scanner...');
      const { createWorker } = await import('tesseract.js');

      const ocrPromise = (async () => {
        const worker = await createWorker('eng', 1, {
          logger: (m) => {
            if (typeof m.progress === 'number') {
              onProgress?.(Math.min(96, Math.max(15, Math.round(m.progress * 100))), m.status || 'Scanning text...');
            }
          },
        });
        const {
          data: { text },
        } = await worker.recognize(file);
        await worker.terminate();
        return text;
      })();

      const timeoutPromise = new Promise<string>((_, reject) =>
        window.setTimeout(() => reject(new Error('OCR timed out')), 22000)
      );

      const text = await Promise.race([ocrPromise, timeoutPromise]);
      onProgress?.(100, 'Scan complete');
      return { text: text.trim(), usedOcr: true };
    } catch {
      onProgress?.(100, 'Ready for manual review');
      return {
        text: '',
        usedOcr: false,
        ocrWarning:
          'Photo attached! Live OCR could not download its language pack offline — paste or type key lines below (or pick a quick template) to auto-log across all cards.',
      };
    }
  }

  return { text: '', usedOcr: false };
}

export const SAMPLE_SCAN_TEMPLATES: Array<{ label: string; text: string }> = [
  {
    label: 'Vaccine Card',
    text: `Cedar Grove Veterinary Clinic
Microchip: 985-112-0048-9271
Weight: 4.25 kg
Rabies 1-Year Booster - Given: 2026-12-10 - Next Due: 2027-12-10
FVRCP Core Booster - Given: 2026-12-10 - Next Due: 2027-12-10
Revolution Plus Flea & Tick - Given: 2026-12-10 - Next Due: 2027-01-10`,
  },
  {
    label: 'Vet Prescription (Rx)',
    text: `Cedar Grove Veterinary Clinic
Weight: 4.18 kg
Rx: Amoxicillin Drops 50mg/ml - 0.8 ml Twice daily for 7 days
Rx: Probiotic Powder Sachet - 1 packet Once daily with wet food
Symptom: Mild right ear redness & occasional scratching
Diet: Sensitive Stomach Salmon Wet Food - 85g AM + PM`,
  },
  {
    label: 'Wellness Visit Sheet',
    text: `Oakwood Animal Hospital
Annual Wellness Exam - Given: 2026-12-11 - Next Due: 2027-12-11
Weight: 9.4 lbs
Broad-Spectrum Dewormer (Drontal) - Given: 2026-12-11 - Next Due: 2027-03-11
Rx: Omega-3 Coat Supplement - 1 pump Once daily`,
  },
];
