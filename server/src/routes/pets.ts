import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { upload } from '../middleware/upload.js';

const router = Router();

const optionalTrimmedString = z.preprocess(
  (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
  z.string().trim().nullable().optional()
);

const optionalPositiveNumber = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : v),
  z.coerce.number().positive().nullable().optional()
);

const petCreateSchema = z.object({
  name: z.string().trim().min(1, 'Pet name is required'),
  species: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? 'cat' : v),
    z.string().trim().min(1, 'Pet species is required').default('cat')
  ),
  breed: optionalTrimmedString,
  dob: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date of birth'),
  microchip_id: optionalTrimmedString,
  target_weight_min_kg: optionalPositiveNumber,
  target_weight_max_kg: optionalPositiveNumber,
  avatar_url: optionalTrimmedString,
});

const petUpdateSchema = petCreateSchema.partial();

router.get('/', async (_req, res, next) => {
  try {
    const pets = await prisma.pet.findMany({
      orderBy: { created_at: 'asc' },
    });
    res.json(pets);
  } catch (err) {
    next(err);
  }
});

router.post('/', upload.single('avatar'), async (req, res, next) => {
  try {
    const parsed = petCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    const avatarUrl = req.file ? `/uploads/${req.file.filename}` : data.avatar_url ?? null;

    const pet = await prisma.pet.create({
      data: {
        name: data.name,
        species: data.species,
        breed: data.breed ?? null,
        dob: new Date(data.dob),
        microchip_id: data.microchip_id ?? null,
        target_weight_min_kg: data.target_weight_min_kg ?? null,
        target_weight_max_kg: data.target_weight_max_kg ?? null,
        avatar_url: avatarUrl,
      },
    });
    res.status(201).json(pet);
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', upload.single('avatar'), async (req, res, next) => {
  try {
    const id = String(req.params.id);
    const parsed = petUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    const updateData: Record<string, unknown> = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.species !== undefined) updateData.species = data.species;
    if (data.breed !== undefined) updateData.breed = data.breed;
    if (data.dob !== undefined) updateData.dob = new Date(data.dob);
    if (data.microchip_id !== undefined) updateData.microchip_id = data.microchip_id;
    if (data.target_weight_min_kg !== undefined) updateData.target_weight_min_kg = data.target_weight_min_kg;
    if (data.target_weight_max_kg !== undefined) updateData.target_weight_max_kg = data.target_weight_max_kg;
    if (req.file) {
      updateData.avatar_url = `/uploads/${req.file.filename}`;
    } else if (data.avatar_url !== undefined) {
      updateData.avatar_url = data.avatar_url;
    }

    const pet = await prisma.pet.update({
      where: { id },
      data: updateData,
    });
    res.json(pet);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const id = String(req.params.id);
    await prisma.pet.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
