export type CareCategory = 'VACCINE' | 'DEWORMING' | 'FLEA_TICK' | 'VET_VISIT';
export type HealthLogType = 'MEDICATION' | 'SYMPTOM' | 'DIET';
export type DoseStatus = 'GIVEN' | 'SKIPPED';
export type WeightRange = '1M' | '3M' | '6M' | '1Y' | 'ALL';
export type DocumentCategory = 'VACCINE_CARD' | 'PRESCRIPTION' | 'VET_REPORT' | 'OTHER';

export interface PetDocument {
  id: string;
  pet_id: string;
  file_name: string;
  doc_category: DocumentCategory;
  file_url: string;
  extracted_text: string;
  auto_logged_count: number;
  uploaded_at: string;
}

export interface Pet {
  id: string;
  name: string;
  species: string;
  breed: string | null;
  dob: string;
  microchip_id: string | null;
  target_weight_min_kg: number | null;
  target_weight_max_kg: number | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeightLog {
  id: string;
  pet_id: string;
  recorded_at: string;
  weight_kg: number;
  note: string | null;
}

export interface CareEvent {
  id: string;
  pet_id: string;
  category: CareCategory;
  title: string;
  date_given: string;
  next_due_date: string | null;
  clinic_name: string | null;
  notes: string | null;
}

export interface MedicationDose {
  id: string;
  health_log_id: string;
  administered_at: string;
  status: DoseStatus;
}

export interface HealthLog {
  id: string;
  pet_id: string;
  log_type: HealthLogType;
  title: string;
  dosage_or_detail: string | null;
  frequency: string | null;
  is_active_med: boolean;
  photo_url: string | null;
  logged_at: string;
  doses?: MedicationDose[];
}

export interface VetSummaryData {
  generatedAt: string;
  pet: Pet;
  latestWeight: WeightLog | null;
  weightDrift: {
    rollingAvgKg: number | null;
    driftPercent: number;
    isSignificant: boolean;
  };
  weights6m: WeightLog[];
  careEvents: CareEvent[];
  activeMedications: HealthLog[];
  recentSymptoms: HealthLog[];
  recentDiet: HealthLog[];
}

export interface DeckPageMeta {
  index: number;
  id: string;
  label: string;
  shortLabel: string;
}
