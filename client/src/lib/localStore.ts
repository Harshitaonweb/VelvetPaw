import type {
  CareCategory,
  CareEvent,
  DocumentCategory,
  DoseStatus,
  HealthLog,
  HealthLogType,
  MedicationDose,
  Pet,
  PetDocument,
  WeightLog,
} from '../types';

const STORAGE_KEY = 'velvetpaw_store_v1';

export interface VelvetPawPreferences {
  soundEnabled: boolean;
  includeWeightChart: boolean;
  includeVaccines: boolean;
  includeSymptoms: boolean;
}

export interface VelvetPawLocalStore {
  version: number;
  pets: Pet[];
  activePetId: string | null;
  weights: WeightLog[];
  careEvents: CareEvent[];
  healthLogs: HealthLog[];
  documents: PetDocument[];
  preferences: VelvetPawPreferences;
}

const DEFAULT_PREFERENCES: VelvetPawPreferences = {
  soundEnabled: true,
  includeWeightChart: true,
  includeVaccines: true,
  includeSymptoms: true,
};

const EMPTY_STORE: VelvetPawLocalStore = {
  version: 1,
  pets: [],
  activePetId: null,
  weights: [],
  careEvents: [],
  healthLogs: [],
  documents: [],
  preferences: DEFAULT_PREFERENCES,
};

export function createUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function loadLocalStore(): VelvetPawLocalStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...EMPTY_STORE, preferences: { ...DEFAULT_PREFERENCES } };
    }
    const parsed = JSON.parse(raw) as Partial<VelvetPawLocalStore>;
    return {
      version: 1,
      pets: Array.isArray(parsed.pets) ? parsed.pets : [],
      activePetId: typeof parsed.activePetId === 'string' ? parsed.activePetId : null,
      weights: Array.isArray(parsed.weights) ? parsed.weights : [],
      careEvents: Array.isArray(parsed.careEvents) ? parsed.careEvents : [],
      healthLogs: Array.isArray(parsed.healthLogs) ? parsed.healthLogs : [],
      documents: Array.isArray(parsed.documents) ? parsed.documents : [],
      preferences: {
        ...DEFAULT_PREFERENCES,
        ...(parsed.preferences ?? {}),
      },
    };
  } catch {
    return { ...EMPTY_STORE, preferences: { ...DEFAULT_PREFERENCES } };
  }
}

export function saveLocalStore(store: VelvetPawLocalStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.warn('[VelvetPaw] Unable to write to localStorage:', err);
  }
}

export async function fileToOptimizedDataUrl(file: File): Promise<string> {
  if (file.type === 'image/svg+xml') {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read image file'));
      reader.readAsDataURL(file);
    });
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 720;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = maxDim / Math.max(width, height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => resolve(String(reader.result));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function buildPetBackupJson(
  pet: Pet,
  weights: WeightLog[],
  careEvents: CareEvent[],
  healthLogs: HealthLog[]
) {
  return {
    app: 'VelvetPaw',
    version: '1.0',
    exportedAt: new Date().toISOString(),
    pet: {
      id: pet.id,
      name: pet.name,
      species: pet.species,
      breed: pet.breed,
      dob: pet.dob,
      microchip_id: pet.microchip_id,
      target_weight_min_kg: pet.target_weight_min_kg,
      target_weight_max_kg: pet.target_weight_max_kg,
      avatar_url: pet.avatar_url,
    },
    weight_logs: weights,
    care_events: careEvents,
    health_logs: healthLogs,
  };
}

export function createLocalPetRecord(input: {
  name: string;
  species: string;
  breed?: string | null;
  dob: string;
  microchip_id?: string | null;
  target_weight_min_kg?: number | null;
  target_weight_max_kg?: number | null;
  avatar_url?: string | null;
}): Pet {
  const now = new Date().toISOString();
  return {
    id: createUuid(),
    name: input.name,
    species: input.species,
    breed: input.breed ?? null,
    dob: input.dob,
    microchip_id: input.microchip_id ?? null,
    target_weight_min_kg: input.target_weight_min_kg ?? null,
    target_weight_max_kg: input.target_weight_max_kg ?? null,
    avatar_url: input.avatar_url ?? null,
    created_at: now,
    updated_at: now,
  };
}

export function createLocalWeightRecord(
  petId: string,
  input: { weight_kg: number; recorded_at?: string; note?: string | null }
): WeightLog {
  return {
    id: createUuid(),
    pet_id: petId,
    weight_kg: Number(input.weight_kg.toFixed(2)),
    recorded_at: input.recorded_at ?? new Date().toISOString(),
    note: input.note ?? null,
  };
}

export function createLocalCareRecord(
  petId: string,
  input: {
    category: CareCategory;
    title: string;
    date_given: string;
    next_due_date?: string | null;
    clinic_name?: string | null;
    notes?: string | null;
  }
): CareEvent {
  return {
    id: createUuid(),
    pet_id: petId,
    category: input.category,
    title: input.title,
    date_given: input.date_given,
    next_due_date: input.next_due_date ?? null,
    clinic_name: input.clinic_name ?? null,
    notes: input.notes ?? null,
  };
}

export function createLocalHealthRecord(
  petId: string,
  input: {
    log_type: HealthLogType;
    title: string;
    dosage_or_detail?: string | null;
    frequency?: string | null;
    is_active_med: boolean;
    photo_url?: string | null;
    logged_at?: string;
  }
): HealthLog {
  return {
    id: createUuid(),
    pet_id: petId,
    log_type: input.log_type,
    title: input.title,
    dosage_or_detail: input.dosage_or_detail ?? null,
    frequency: input.frequency ?? null,
    is_active_med: input.log_type === 'MEDICATION' ? input.is_active_med : false,
    photo_url: input.photo_url ?? null,
    logged_at: input.logged_at ?? new Date().toISOString(),
    doses: [],
  };
}

export function createLocalDoseRecord(healthLogId: string, status: DoseStatus = 'GIVEN'): MedicationDose {
  return {
    id: createUuid(),
    health_log_id: healthLogId,
    administered_at: new Date().toISOString(),
    status,
  };
}

export function createLocalDocumentRecord(
  petId: string,
  input: {
    file_name: string;
    doc_category: DocumentCategory;
    file_url: string;
    extracted_text: string;
    auto_logged_count: number;
  }
): PetDocument {
  return {
    id: createUuid(),
    pet_id: petId,
    file_name: input.file_name,
    doc_category: input.doc_category,
    file_url: input.file_url,
    extracted_text: input.extracted_text,
    auto_logged_count: input.auto_logged_count,
    uploaded_at: new Date().toISOString(),
  };
}
