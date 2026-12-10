import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const router = Router();

const careCategoryEnum = z.enum(['VACCINE', 'DEWORMING', 'FLEA_TICK', 'VET_VISIT']);

const careCreateSchema = z.object({
  category: careCategoryEnum,
  title: z.string().trim().min(1, 'Title is required'),
  date_given: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date given'),
  next_due_date: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid next due date')
    .nullable()
    .optional(),
  clinic_name: z.string().trim().nullable().optional(),
  notes: z.string().trim().nullable().optional(),
});

const careUpdateSchema = careCreateSchema.partial();

router.get('/pets/:petId/care-events', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const events = await prisma.careEvent.findMany({
      where: { pet_id: petId },
      orderBy: [{ next_due_date: 'asc' }, { date_given: 'desc' }],
    });
    res.json(events);
  } catch (err) {
    next(err);
  }
});

router.post('/pets/:petId/care-events', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const parsed = careCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    const created = await prisma.careEvent.create({
      data: {
        pet_id: petId,
        category: d.category,
        title: d.title,
        date_given: new Date(d.date_given),
        next_due_date: d.next_due_date ? new Date(d.next_due_date) : null,
        clinic_name: d.clinic_name ?? null,
        notes: d.notes ?? null,
      },
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/care-events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const parsed = careUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    const updated = await prisma.careEvent.update({
      where: { id },
      data: {
        ...(d.category !== undefined ? { category: d.category } : {}),
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.date_given !== undefined ? { date_given: new Date(d.date_given) } : {}),
        ...(d.next_due_date !== undefined
          ? { next_due_date: d.next_due_date ? new Date(d.next_due_date) : null }
          : {}),
        ...(d.clinic_name !== undefined ? { clinic_name: d.clinic_name } : {}),
        ...(d.notes !== undefined ? { notes: d.notes } : {}),
      },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/care-events/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.careEvent.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
