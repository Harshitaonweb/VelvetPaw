import Dexie, { type Table } from 'dexie';
import type { CareEvent, HealthLog, Pet, WeightLog } from '../types';

class VelvetPawOfflineDB extends Dexie {
  pets!: Table<Pet, string>;
  weights!: Table<WeightLog, string>;
  careEvents!: Table<CareEvent, string>;
  healthLogs!: Table<HealthLog, string>;

  constructor() {
    super('VelvetPawOfflineDB');
    this.version(1).stores({
      pets: 'id',
      weights: 'id, pet_id, recorded_at',
      careEvents: 'id, pet_id, next_due_date',
      healthLogs: 'id, pet_id, log_type, logged_at',
    });
  }
}

export const offlineDb = new VelvetPawOfflineDB();

export async function cacheAllPetData(
  pets: Pet[],
  activePetId: string,
  weights: WeightLog[],
  careEvents: CareEvent[],
  healthLogs: HealthLog[]
) {
  await offlineDb.transaction(
    'rw',
    offlineDb.pets,
    offlineDb.weights,
    offlineDb.careEvents,
    offlineDb.healthLogs,
    async () => {
      await offlineDb.pets.clear();
      if (pets.length > 0) await offlineDb.pets.bulkPut(pets);

      await offlineDb.weights.where('pet_id').equals(activePetId).delete();
      if (weights.length > 0) await offlineDb.weights.bulkPut(weights);

      await offlineDb.careEvents.where('pet_id').equals(activePetId).delete();
      if (careEvents.length > 0) await offlineDb.careEvents.bulkPut(careEvents);

      await offlineDb.healthLogs.where('pet_id').equals(activePetId).delete();
      if (healthLogs.length > 0) await offlineDb.healthLogs.bulkPut(healthLogs);
    }
  );
}

export async function loadCachedPetData(preferredPetId?: string | null) {
  const pets = await offlineDb.pets.toArray();
  const pet = (preferredPetId ? pets.find((p) => p.id === preferredPetId) : null) ?? pets[0] ?? null;
  if (!pet) return { pets: [], pet: null, weights: [], careEvents: [], healthLogs: [] };

  const [weights, careEvents, healthLogs] = await Promise.all([
    offlineDb.weights.where('pet_id').equals(pet.id).sortBy('recorded_at'),
    offlineDb.careEvents.where('pet_id').equals(pet.id).toArray(),
    offlineDb.healthLogs.where('pet_id').equals(pet.id).reverse().sortBy('logged_at'),
  ]);

  return { pets, pet, weights, careEvents, healthLogs };
}
