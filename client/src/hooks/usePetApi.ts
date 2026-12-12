import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  createLocalCareRecord,
  createLocalDocumentRecord,
  createLocalDoseRecord,
  createLocalHealthRecord,
  createLocalPetRecord,
  createLocalWeightRecord,
  createUuid,
  fileToOptimizedDataUrl,
  loadLocalStore,
  saveLocalStore,
  type VelvetPawLocalStore,
  type VelvetPawPreferences,
} from '../lib/localStore';
import { cacheAllPetData } from '../lib/offlineDb';
import type { CareCategory, CareEvent, DocumentCategory, HealthLog, HealthLogType, Pet } from '../types';

export function usePetApi() {
  const [store, setStore] = useState<VelvetPawLocalStore>(() => loadLocalStore());

  const updateStore = useCallback(
    (updater: (prev: VelvetPawLocalStore) => VelvetPawLocalStore) => {
      setStore((prev) => {
        const next = updater(prev);
        saveLocalStore(next);
        return next;
      });
    },
    []
  );

  const activePet: Pet | null = useMemo(() => {
    if (store.pets.length === 0) return null;
    return store.pets.find((p) => p.id === store.activePetId) ?? store.pets[0];
  }, [store.pets, store.activePetId]);

  const weights = useMemo(() => {
    if (!activePet) return [];
    return store.weights
      .filter((w) => w.pet_id === activePet.id)
      .sort((a, b) => new Date(a.recorded_at).getTime() - new Date(b.recorded_at).getTime());
  }, [store.weights, activePet]);

  const careEvents = useMemo(() => {
    if (!activePet) return [];
    return store.careEvents
      .filter((c) => c.pet_id === activePet.id)
      .sort((a, b) => {
        const ta = a.next_due_date ? new Date(a.next_due_date).getTime() : Number.MAX_SAFE_INTEGER;
        const tb = b.next_due_date ? new Date(b.next_due_date).getTime() : Number.MAX_SAFE_INTEGER;
        return ta - tb;
      });
  }, [store.careEvents, activePet]);

  const healthLogs = useMemo(() => {
    if (!activePet) return [];
    return store.healthLogs
      .filter((h) => h.pet_id === activePet.id)
      .sort((a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime());
  }, [store.healthLogs, activePet]);

  const documents = useMemo(() => {
    if (!activePet) return [];
    return store.documents
      .filter((d) => d.pet_id === activePet.id)
      .sort((a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime());
  }, [store.documents, activePet]);

  // Keep Dexie IndexedDB mirror updated silently
  useEffect(() => {
    if (activePet) {
      cacheAllPetData(store.pets, activePet.id, weights, careEvents, healthLogs).catch(() => {});
    }
  }, [store.pets, activePet, weights, careEvents, healthLogs]);

  const updatePreferences = useCallback(
    (patch: Partial<VelvetPawPreferences>) => {
      updateStore((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      }));
    },
    [updateStore]
  );

  const selectPet = useCallback(
    async (petId: string) => {
      updateStore((prev) => ({
        ...prev,
        activePetId: petId,
      }));
    },
    [updateStore]
  );

  const createPet = useCallback(
    async (payload: FormData) => {
      const name = String(payload.get('name') ?? '').trim();
      const species = String(payload.get('species') ?? '').trim() || 'Other';
      const breed = String(payload.get('breed') ?? '').trim() || null;
      const dob = String(payload.get('dob') ?? new Date().toISOString());
      const microchipId = String(payload.get('microchip_id') ?? '').trim() || null;
      const minRaw = String(payload.get('target_weight_min_kg') ?? '').trim();
      const maxRaw = String(payload.get('target_weight_max_kg') ?? '').trim();
      const minKg = minRaw ? Number.parseFloat(minRaw) : null;
      const maxKg = maxRaw ? Number.parseFloat(maxRaw) : null;

      let avatarUrl: string | null = null;
      const avatarFile = payload.get('avatar');
      if (avatarFile instanceof File && avatarFile.size > 0) {
        avatarUrl = await fileToOptimizedDataUrl(avatarFile);
      }

      const newPet = createLocalPetRecord({
        name,
        species,
        breed,
        dob,
        microchip_id: microchipId,
        target_weight_min_kg: Number.isFinite(minKg) ? minKg : null,
        target_weight_max_kg: Number.isFinite(maxKg) ? maxKg : null,
        avatar_url: avatarUrl,
      });

      updateStore((prev) => ({
        ...prev,
        pets: [...prev.pets, newPet],
        activePetId: newPet.id,
      }));

      return newPet;
    },
    [updateStore]
  );

  const updatePet = useCallback(
    async (payload: FormData) => {
      if (!activePet) return;
      const name = String(payload.get('name') ?? activePet.name).trim();
      const species = String(payload.get('species') ?? activePet.species).trim() || activePet.species;
      const breed = String(payload.get('breed') ?? '').trim() || null;
      const dob = String(payload.get('dob') ?? activePet.dob);
      const microchipId = String(payload.get('microchip_id') ?? '').trim() || null;
      const minRaw = String(payload.get('target_weight_min_kg') ?? '').trim();
      const maxRaw = String(payload.get('target_weight_max_kg') ?? '').trim();
      const minKg = minRaw ? Number.parseFloat(minRaw) : null;
      const maxKg = maxRaw ? Number.parseFloat(maxRaw) : null;

      let avatarUrl = activePet.avatar_url;
      const avatarFile = payload.get('avatar');
      if (avatarFile instanceof File && avatarFile.size > 0) {
        avatarUrl = await fileToOptimizedDataUrl(avatarFile);
      }

      updateStore((prev) => ({
        ...prev,
        pets: prev.pets.map((p) =>
          p.id === activePet.id
            ? {
                ...p,
                name,
                species,
                breed,
                dob,
                microchip_id: microchipId,
                target_weight_min_kg: Number.isFinite(minKg) ? minKg : null,
                target_weight_max_kg: Number.isFinite(maxKg) ? maxKg : null,
                avatar_url: avatarUrl,
                updated_at: new Date().toISOString(),
              }
            : p
        ),
      }));
    },
    [activePet, updateStore]
  );

  const deletePet = useCallback(
    async (id: string) => {
      updateStore((prev) => {
        const remaining = prev.pets.filter((p) => p.id !== id);
        const nextActive =
          prev.activePetId === id ? (remaining[0]?.id ?? null) : prev.activePetId;
        return {
          ...prev,
          pets: remaining,
          activePetId: nextActive,
          weights: prev.weights.filter((w) => w.pet_id !== id),
          careEvents: prev.careEvents.filter((c) => c.pet_id !== id),
          healthLogs: prev.healthLogs.filter((h) => h.pet_id !== id),
          documents: prev.documents.filter((d) => d.pet_id !== id),
        };
      });
    },
    [updateStore]
  );

  const addWeight = useCallback(
    async (data: { weight_kg: number; recorded_at?: string; note?: string | null }) => {
      if (!activePet) return;
      const record = createLocalWeightRecord(activePet.id, data);
      updateStore((prev) => ({
        ...prev,
        weights: [...prev.weights, record],
      }));
    },
    [activePet, updateStore]
  );

  const updateWeight = useCallback(
    async (id: string, data: { weight_kg?: number; recorded_at?: string; note?: string | null }) => {
      updateStore((prev) => ({
        ...prev,
        weights: prev.weights.map((w) =>
          w.id === id
            ? {
                ...w,
                ...(data.weight_kg !== undefined
                  ? { weight_kg: Number(data.weight_kg.toFixed(2)) }
                  : {}),
                ...(data.recorded_at !== undefined ? { recorded_at: data.recorded_at } : {}),
                ...(data.note !== undefined ? { note: data.note } : {}),
              }
            : w
        ),
      }));
    },
    [updateStore]
  );

  const deleteWeight = useCallback(
    async (id: string) => {
      updateStore((prev) => ({
        ...prev,
        weights: prev.weights.filter((w) => w.id !== id),
      }));
    },
    [updateStore]
  );

  const addCareEvent = useCallback(
    async (data: {
      category: CareCategory;
      title: string;
      date_given: string;
      next_due_date?: string | null;
      clinic_name?: string | null;
      notes?: string | null;
    }) => {
      if (!activePet) return;
      const record = createLocalCareRecord(activePet.id, data);
      updateStore((prev) => ({
        ...prev,
        careEvents: [...prev.careEvents, record],
      }));
    },
    [activePet, updateStore]
  );

  const rollCareEventForward = useCallback(
    async (event: CareEvent) => {
      const today = new Date();
      let nextDue: Date;
      if (event.next_due_date) {
        const oldGiven = new Date(event.date_given).getTime();
        const oldNext = new Date(event.next_due_date).getTime();
        const intervalDays = Math.max(
          30,
          Math.round((oldNext - oldGiven) / (1000 * 60 * 60 * 24))
        );
        nextDue = new Date(today);
        nextDue.setDate(nextDue.getDate() + intervalDays);
      } else {
        nextDue = new Date(today);
        const defaultDays =
          event.category === 'FLEA_TICK' ? 30 : event.category === 'DEWORMING' ? 90 : 365;
        nextDue.setDate(nextDue.getDate() + defaultDays);
      }

      updateStore((prev) => ({
        ...prev,
        careEvents: prev.careEvents.map((c) =>
          c.id === event.id
            ? {
                ...c,
                date_given: today.toISOString(),
                next_due_date: nextDue.toISOString(),
              }
            : c
        ),
      }));
    },
    [updateStore]
  );

  const deleteCareEvent = useCallback(
    async (id: string) => {
      updateStore((prev) => ({
        ...prev,
        careEvents: prev.careEvents.filter((c) => c.id !== id),
      }));
    },
    [updateStore]
  );

  const addHealthLog = useCallback(
    async (payload: FormData) => {
      if (!activePet) return;
      const logType = (String(payload.get('log_type') ?? 'SYMPTOM') as HealthLogType);
      const title = String(payload.get('title') ?? '').trim();
      const detail = String(payload.get('dosage_or_detail') ?? '').trim() || null;
      const frequency = String(payload.get('frequency') ?? '').trim() || null;
      const isActiveMed = String(payload.get('is_active_med') ?? 'false') === 'true';

      let photoUrl: string | null = null;
      const photoFile = payload.get('photo');
      if (photoFile instanceof File && photoFile.size > 0) {
        photoUrl = await fileToOptimizedDataUrl(photoFile);
      }

      const record = createLocalHealthRecord(activePet.id, {
        log_type: logType,
        title,
        dosage_or_detail: detail,
        frequency,
        is_active_med: isActiveMed,
        photo_url: photoUrl,
      });

      updateStore((prev) => ({
        ...prev,
        healthLogs: [record, ...prev.healthLogs],
      }));
    },
    [activePet, updateStore]
  );

  const giveDose = useCallback(
    async (healthLogId: string) => {
      const dose = createLocalDoseRecord(healthLogId, 'GIVEN');
      updateStore((prev) => ({
        ...prev,
        healthLogs: prev.healthLogs.map((h) =>
          h.id === healthLogId
            ? { ...h, doses: [dose, ...(h.doses ?? [])] }
            : h
        ),
      }));
    },
    [updateStore]
  );

  const toggleActiveMed = useCallback(
    async (log: HealthLog) => {
      updateStore((prev) => ({
        ...prev,
        healthLogs: prev.healthLogs.map((h) =>
          h.id === log.id ? { ...h, is_active_med: !h.is_active_med } : h
        ),
      }));
    },
    [updateStore]
  );

  const deleteHealthLog = useCallback(
    async (id: string) => {
      updateStore((prev) => ({
        ...prev,
        healthLogs: prev.healthLogs.filter((h) => h.id !== id),
      }));
    },
    [updateStore]
  );

  const importBackup = useCallback(
    async (rawJson: unknown) => {
      if (!activePet || typeof rawJson !== 'object' || rawJson === null) {
        throw new Error('Invalid backup JSON');
      }
      const data = rawJson as {
        pet?: Partial<Pet>;
        weight_logs?: Array<{ recorded_at: string; weight_kg: number; note?: string | null }>;
        care_events?: Array<{
          category: CareCategory;
          title: string;
          date_given: string;
          next_due_date?: string | null;
          clinic_name?: string | null;
          notes?: string | null;
        }>;
        health_logs?: Array<{
          log_type: HealthLogType;
          title: string;
          dosage_or_detail?: string | null;
          frequency?: string | null;
          is_active_med?: boolean;
          photo_url?: string | null;
          logged_at?: string;
          doses?: Array<{ administered_at: string; status: 'GIVEN' | 'SKIPPED' }>;
        }>;
      };

      if (!data.pet || !data.pet.name) {
        throw new Error('Missing pet profile in backup');
      }

      updateStore((prev) => {
        const petId = activePet.id;
        const updatedPet: Pet = {
          ...activePet,
          name: data.pet!.name!,
          species: data.pet!.species ?? activePet.species,
          breed: data.pet!.breed ?? null,
          dob: data.pet!.dob ?? activePet.dob,
          microchip_id: data.pet!.microchip_id ?? null,
          target_weight_min_kg: data.pet!.target_weight_min_kg ?? null,
          target_weight_max_kg: data.pet!.target_weight_max_kg ?? null,
          avatar_url: data.pet!.avatar_url ?? activePet.avatar_url,
          updated_at: new Date().toISOString(),
        };

        const importedWeights = (data.weight_logs ?? []).map((w) =>
          createLocalWeightRecord(petId, w)
        );
        const importedCare = (data.care_events ?? []).map((c) =>
          createLocalCareRecord(petId, c)
        );
        const importedHealth: HealthLog[] = (data.health_logs ?? []).map((h) => {
          const logId = createUuid();
          return {
            id: logId,
            pet_id: petId,
            log_type: h.log_type,
            title: h.title,
            dosage_or_detail: h.dosage_or_detail ?? null,
            frequency: h.frequency ?? null,
            is_active_med: Boolean(h.is_active_med),
            photo_url: h.photo_url ?? null,
            logged_at: h.logged_at ?? new Date().toISOString(),
            doses: (h.doses ?? []).map((d) => ({
              id: createUuid(),
              health_log_id: logId,
              administered_at: d.administered_at,
              status: d.status,
            })),
          };
        });

        return {
          ...prev,
          pets: prev.pets.map((p) => (p.id === petId ? updatedPet : p)),
          weights: [...prev.weights.filter((w) => w.pet_id !== petId), ...importedWeights],
          careEvents: [...prev.careEvents.filter((c) => c.pet_id !== petId), ...importedCare],
          healthLogs: [...prev.healthLogs.filter((h) => h.pet_id !== petId), ...importedHealth],
        };
      });
    },
    [activePet, updateStore]
  );

  const applyScannedDocument = useCallback(
    async (input: {
      fileName: string;
      docCategory: DocumentCategory;
      fileUrl: string;
      extractedText: string;
      microchipId: string | null;
      weights: Array<{ weight_kg: number; recorded_at?: string; note?: string | null }>;
      careEvents: Array<{
        category: CareCategory;
        title: string;
        date_given: string;
        next_due_date?: string | null;
        clinic_name?: string | null;
        notes?: string | null;
      }>;
      healthLogs: Array<{
        log_type: HealthLogType;
        title: string;
        dosage_or_detail?: string | null;
        frequency?: string | null;
        is_active_med: boolean;
        attach_doc_photo?: boolean;
      }>;
    }) => {
      if (!activePet) return 0;
      const petId = activePet.id;
      const newWeights = input.weights.map((w) => createLocalWeightRecord(petId, w));
      const newCare = input.careEvents.map((c) => createLocalCareRecord(petId, c));
      const newHealth = input.healthLogs.map((h) =>
        createLocalHealthRecord(petId, {
          log_type: h.log_type,
          title: h.title,
          dosage_or_detail: h.dosage_or_detail ?? null,
          frequency: h.frequency ?? null,
          is_active_med: h.is_active_med,
          photo_url:
            h.attach_doc_photo && input.fileUrl.startsWith('data:image/') ? input.fileUrl : null,
        })
      );

      const totalLogged =
        newWeights.length + newCare.length + newHealth.length + (input.microchipId ? 1 : 0);

      const docRecord = createLocalDocumentRecord(petId, {
        file_name: input.fileName,
        doc_category: input.docCategory,
        file_url: input.fileUrl,
        extracted_text: input.extractedText,
        auto_logged_count: totalLogged,
      });

      updateStore((prev) => ({
        ...prev,
        pets: input.microchipId
          ? prev.pets.map((p) =>
              p.id === petId
                ? { ...p, microchip_id: input.microchipId, updated_at: new Date().toISOString() }
                : p
            )
          : prev.pets,
        weights: [...prev.weights, ...newWeights],
        careEvents: [...prev.careEvents, ...newCare],
        healthLogs: [...newHealth, ...prev.healthLogs],
        documents: [docRecord, ...prev.documents],
      }));

      return totalLogged;
    },
    [activePet, updateStore]
  );

  const deleteDocument = useCallback(
    async (id: string) => {
      updateStore((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== id),
      }));
    },
    [updateStore]
  );

  return {
    pets: store.pets,
    pet: activePet,
    weights,
    careEvents,
    healthLogs,
    documents,
    preferences: store.preferences,
    loading: false,
    isOffline: false,
    error: null,
    updatePreferences,
    selectPet,
    createPet,
    deletePet,
    addWeight,
    updateWeight,
    deleteWeight,
    addCareEvent,
    rollCareEventForward,
    deleteCareEvent,
    addHealthLog,
    giveDose,
    toggleActiveMed,
    deleteHealthLog,
    updatePet,
    importBackup,
    applyScannedDocument,
    deleteDocument,
  };
}
