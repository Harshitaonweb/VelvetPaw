import type {
  CareCategory,
  CareEvent,
  DoseStatus,
  HealthLog,
  HealthLogType,
  MedicationDose,
  Pet,
  VetSummaryData,
  WeightLog,
  WeightRange,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...options,
    headers: {
      ...(options?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options?.headers ?? {}),
    },
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(errText || `HTTP ${res.status}`);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return res.json() as Promise<T>;
}

export const api = {
  getPets: () => request<Pet[]>('/api/pets'),

  createPet: (payload: Partial<Pet> | FormData) =>
    request<Pet>('/api/pets', {
      method: 'POST',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  updatePet: (id: string, payload: Partial<Pet> | FormData) =>
    request<Pet>(`/api/pets/${id}`, {
      method: 'PATCH',
      body: payload instanceof FormData ? payload : JSON.stringify(payload),
    }),

  deletePet: (id: string) =>
    request<void>(`/api/pets/${id}`, {
      method: 'DELETE',
    }),

  getWeights: (petId: string, range: WeightRange = 'ALL') =>
    request<WeightLog[]>(`/api/pets/${petId}/weights?range=${range.toLowerCase()}`),

  createWeight: (petId: string, data: { weight_kg: number; recorded_at?: string; note?: string | null }) =>
    request<WeightLog>(`/api/pets/${petId}/weights`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateWeight: (id: string, data: { weight_kg?: number; recorded_at?: string; note?: string | null }) =>
    request<WeightLog>(`/api/weights/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteWeight: (id: string) =>
    request<void>(`/api/weights/${id}`, {
      method: 'DELETE',
    }),

  getCareEvents: (petId: string) => request<CareEvent[]>(`/api/pets/${petId}/care-events`),

  createCareEvent: (
    petId: string,
    data: {
      category: CareCategory;
      title: string;
      date_given: string;
      next_due_date?: string | null;
      clinic_name?: string | null;
      notes?: string | null;
    }
  ) =>
    request<CareEvent>(`/api/pets/${petId}/care-events`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateCareEvent: (id: string, data: Partial<CareEvent>) =>
    request<CareEvent>(`/api/care-events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteCareEvent: (id: string) =>
    request<void>(`/api/care-events/${id}`, {
      method: 'DELETE',
    }),

  getHealthLogs: (petId: string, type: HealthLogType | 'ALL' = 'ALL') =>
    request<HealthLog[]>(`/api/pets/${petId}/health-logs?type=${type}`),

  createHealthLog: (petId: string, payload: FormData) =>
    request<HealthLog>(`/api/pets/${petId}/health-logs`, {
      method: 'POST',
      body: payload,
    }),

  updateHealthLog: (id: string, data: Partial<HealthLog>) =>
    request<HealthLog>(`/api/health-logs/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteHealthLog: (id: string) =>
    request<void>(`/api/health-logs/${id}`, {
      method: 'DELETE',
    }),

  logDose: (healthLogId: string, status: DoseStatus = 'GIVEN') =>
    request<MedicationDose>(`/api/health-logs/${healthLogId}/doses`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  getVetSummary: (petId: string) => request<VetSummaryData>(`/api/pets/${petId}/vet-summary`),

  importBackup: (petId: string, jsonPayload: unknown) =>
    request<{ ok: boolean }>(`/api/pets/${petId}/import`, {
      method: 'POST',
      body: JSON.stringify(jsonPayload),
    }),
};
