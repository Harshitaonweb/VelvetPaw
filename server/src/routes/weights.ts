import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const router = Router();

const weightCreateSchema = z.object({
  weight_kg: z.coerce.number().positive('Weight must be positive').max(50, 'Weight seems too high for a cat'),
  recorded_at: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date').optional(),
  note: z.string().trim().nullable().optional(),
});

const weightUpdateSchema = weightCreateSchema.partial();

function getRangeCutoff(range?: string): Date | null {
  const now = new Date();
  const normalized = (range || 'all').toLowerCase();
  if (normalized === '1m') {
    now.setMonth(now.getMonth() - 1);
    return now;
  }
  if (normalized === '3m') {
    now.setMonth(now.getMonth() - 3);
    return now;
  }
  if (normalized === '6m') {
    now.setMonth(now.getMonth() - 6);
    return now;
  }
  if (normalized === '1y') {
    now.setFullYear(now.getFullYear() - 1);
    return now;
  }
  return null;
}

router.get('/pets/:petId/weights', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const range = typeof req.query.range === 'string' ? req.query.range : 'all';
    const cutoff = getRangeCutoff(range);

    const weights = await prisma.weightLog.findMany({
      where: {
        pet_id: petId,
        ...(cutoff ? { recorded_at: { gte: cutoff } } : {}),
      },
      orderBy: { recorded_at: 'asc' },
    });

    res.json(weights);
  } catch (err) {
    next(err);
  }
});

router.post('/pets/:petId/weights', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const parsed = weightCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const { weight_kg, recorded_at, note } = parsed.data;
    const weight = await prisma.weightLog.create({
      data: {
        pet_id: petId,
        weight_kg: Number(weight_kg.toFixed(2)),
        recorded_at: recorded_at ? new Date(recorded_at) : new Date(),
        note: note ?? null,
      },
    });
    res.status(201).json(weight);
  } catch (err) {
    next(err);
  }
});

router.patch('/weights/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const parsed = weightUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const { weight_kg, recorded_at, note } = parsed.data;
    const updated = await prisma.weightLog.update({
      where: { id },
      data: {
        ...(weight_kg !== undefined ? { weight_kg: Number(weight_kg.toFixed(2)) } : {}),
        ...(recorded_at !== undefined ? { recorded_at: new Date(recorded_at) } : {}),
        ...(note !== undefined ? { note } : {}),
      },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/weights/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.weightLog.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
