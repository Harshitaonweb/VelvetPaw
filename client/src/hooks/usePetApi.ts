import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { cacheAllPetData, loadCachedPetData } from '../lib/offlineDb';
import type { CareCategory, CareEvent, HealthLog, Pet, WeightLog } from '../types';

export function usePetApi() {
  const [pets, setPets] = useState<Pet[]>([]);
  const [activePetId, setActivePetId] = useState<string | null>(null);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [careEvents, setCareEvents] = useState<CareEvent[]>([]);
  const [healthLogs, setHealthLogs] = useState<HealthLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activePetIdRef = useRef<string | null>(null);
  activePetIdRef.current = activePetId;

  const loadPetDetails = useCallback(async (allPets: Pet[], targetPetId: string) => {
    const [w, c, h] = await Promise.all([
      api.getWeights(targetPetId, 'ALL'),
      api.getCareEvents(targetPetId),
      api.getHealthLogs(targetPetId, 'ALL'),
    ]);

    setWeights(w);
    setCareEvents(c);
    setHealthLogs(h);
    setIsOffline(false);
    setError(null);
    await cacheAllPetData(allPets, targetPetId, w, c, h);
  }, []);

  const refreshAll = useCallback(
    async (preferredId?: string) => {
      try {
        const allPets = await api.getPets();
        setPets(allPets);

        if (allPets.length === 0) {
          setActivePetId(null);
          setWeights([]);
          setCareEvents([]);
          setHealthLogs([]);
          setIsOffline(false);
          setError(null);
          return;
        }

        const candidateId = preferredId ?? activePetIdRef.current;
        const chosen = allPets.find((p) => p.id === candidateId) ?? allPets[0];
        setActivePetId(chosen.id);
        await loadPetDetails(allPets, chosen.id);
      } catch (err) {
        const cached = await loadCachedPetData(preferredId ?? activePetIdRef.current);
        if (cached && cached.pet) {
          setPets(cached.pets);
          setActivePetId(cached.pet.id);
          setWeights(cached.weights);
          setCareEvents(cached.careEvents);
          setHealthLogs(cached.healthLogs);
          setIsOffline(true);
          setError(null);
        } else {
          setError(err instanceof Error ? err.message : 'Unable to reach VelvetPaw API');
        }
      } finally {
        setLoading(false);
      }
    },
    [loadPetDetails]
  );

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const pet = pets.find((p) => p.id === activePetId) ?? pets[0] ?? null;

  const selectPet = useCallback(
    async (petId: string) => {
      setActivePetId(petId);
      try {
        await loadPetDetails(pets, petId);
      } catch {
        const cached = await loadCachedPetData(petId);
        if (cached && cached.pet) {
          setWeights(cached.weights);
          setCareEvents(cached.careEvents);
          setHealthLogs(cached.healthLogs);
          setIsOffline(true);
        }
      }
    },
    [loadPetDetails, pets]
  );

  const createPet = useCallback(
    async (payload: Partial<Pet> | FormData) => {
      const created = await api.createPet(payload);
      await refreshAll(created.id);
      return created;
    },
    [refreshAll]
  );

  const deletePet = useCallback(
    async (id: string) => {
      await api.deletePet(id);
      const nextPreferred = pets.find((p) => p.id !== id)?.id;
      await refreshAll(nextPreferred);
    },
    [pets, refreshAll]
  );

  const addWeight = useCallback(
    async (data: { weight_kg: number; recorded_at?: string; note?: string | null }) => {
      if (!pet) return;
      await api.createWeight(pet.id, data);
      await refreshAll(pet.id);
    },
    [pet, refreshAll]
  );

  const updateWeight = useCallback(
    async (id: string, data: { weight_kg?: number; recorded_at?: string; note?: string | null }) => {
      await api.updateWeight(id, data);
      await refreshAll(pet?.id);
    },
    [pet?.id, refreshAll]
  );

  const deleteWeight = useCallback(
    async (id: string) => {
      await api.deleteWeight(id);
      await refreshAll(pet?.id);
    },
    [pet?.id, refreshAll]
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
      if (!pet) return;
      await api.createCareEvent(pet.id, data);
      await refreshAll(pet.id);
    },
    [pet, refreshAll]
  );

  const rollCareEventForward = useCallback(
    async (event: CareEvent) => {
      const today = new Date();
      let nextDue: Date | null = null;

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

      await api.updateCareEvent(event.id, {
        date_given: today.toISOString(),
        next_due_date: nextDue.toISOString(),
      });
      await refreshAll(pet?.id);
    },
    [pet?.id, refreshAll]
  );

  const deleteCareEvent = useCallback(
    async (id: string) => {
      await api.deleteCareEvent(id);
      await refreshAll(pet?.id);
    },
    [pet?.id, refreshAll]
  );

  const addHealthLog = useCallback(
    async (payload: FormData) => {
      if (!pet) return;
      await api.createHealthLog(pet.id, payload);
      await refreshAll(pet.id);
    },
    [pet, refreshAll]
  );

  const giveDose = useCallback(
    async (healthLogId: string) => {
      await api.logDose(healthLogId, 'GIVEN');
      await refreshAll(pet?.id);
    },
    [pet?.id, refreshAll]
  );

  const toggleActiveMed = useCallback(
    async (log: HealthLog) => {
      await api.updateHealthLog(log.id, { is_active_med: !log.is_active_med });
      await refreshAll(pet?.id);
    },
    [pet?.id, refreshAll]
  );

  const deleteHealthLog = useCallback(
    async (id: string) => {
      await api.deleteHealthLog(id);
      await refreshAll(pet?.id);
    },
    [pet?.id, refreshAll]
  );

  const updatePet = useCallback(
    async (payload: Partial<Pet> | FormData) => {
      if (!pet) return;
      await api.updatePet(pet.id, payload);
      await refreshAll(pet.id);
    },
    [pet, refreshAll]
  );

  const importBackup = useCallback(
    async (jsonPayload: unknown) => {
      if (!pet) return;
      await api.importBackup(pet.id, jsonPayload);
      await refreshAll(pet.id);
    },
    [pet, refreshAll]
  );

  return {
    pets,
    pet,
    weights,
    careEvents,
    healthLogs,
    loading,
    isOffline,
    error,
    refreshAll,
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
  };
}
