import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { upload } from '../middleware/upload.js';

const router = Router();

const logTypeEnum = z.enum(['MEDICATION', 'SYMPTOM', 'DIET']);
const doseStatusEnum = z.enum(['GIVEN', 'SKIPPED']);

const booleanField = z.preprocess((val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') return val.toLowerCase() === 'true';
  return false;
}, z.boolean());

const healthCreateSchema = z.object({
  log_type: logTypeEnum,
  title: z.string().trim().min(1, 'Title is required'),
  dosage_or_detail: z.string().trim().nullable().optional(),
  frequency: z.string().trim().nullable().optional(),
  is_active_med: booleanField.optional().default(false),
  photo_url: z.string().trim().nullable().optional(),
  logged_at: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date').optional(),
});

const healthUpdateSchema = healthCreateSchema.partial();

const doseCreateSchema = z.object({
  status: doseStatusEnum.default('GIVEN'),
  administered_at: z.string().refine((v) => !Number.isNaN(Date.parse(v)), 'Invalid date').optional(),
});

router.get('/pets/:petId/health-logs', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const rawType = typeof req.query.type === 'string' ? req.query.type.toUpperCase() : 'ALL';
    const validFilter = ['MEDICATION', 'SYMPTOM', 'DIET'].includes(rawType) ? rawType : undefined;

    const logs = await prisma.healthLog.findMany({
      where: {
        pet_id: petId,
        ...(validFilter ? { log_type: validFilter } : {}),
      },
      include: {
        doses: {
          orderBy: { administered_at: 'desc' },
        },
      },
      orderBy: { logged_at: 'desc' },
    });
    res.json(logs);
  } catch (err) {
    next(err);
  }
});

router.post('/pets/:petId/health-logs', upload.single('photo'), async (req, res, next) => {
  try {
    const petId = String(req.params.petId);
    const parsed = healthCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : d.photo_url ?? null;

    const created = await prisma.healthLog.create({
      data: {
        pet_id: petId,
        log_type: d.log_type,
        title: d.title,
        dosage_or_detail: d.dosage_or_detail ?? null,
        frequency: d.frequency ?? null,
        is_active_med: d.log_type === 'MEDICATION' ? d.is_active_med : false,
        photo_url: photoUrl,
        logged_at: d.logged_at ? new Date(d.logged_at) : new Date(),
      },
      include: { doses: true },
    });
    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

router.patch('/health-logs/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const parsed = healthUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const d = parsed.data;
    const updated = await prisma.healthLog.update({
      where: { id },
      data: {
        ...(d.title !== undefined ? { title: d.title } : {}),
        ...(d.dosage_or_detail !== undefined ? { dosage_or_detail: d.dosage_or_detail } : {}),
        ...(d.frequency !== undefined ? { frequency: d.frequency } : {}),
        ...(d.is_active_med !== undefined ? { is_active_med: d.is_active_med } : {}),
        ...(d.logged_at !== undefined ? { logged_at: new Date(d.logged_at) } : {}),
      },
      include: {
        doses: { orderBy: { administered_at: 'desc' } },
      },
    });
    res.json(updated);
  } catch (err) {
    next(err);
  }
});

router.delete('/health-logs/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    await prisma.healthLog.delete({ where: { id } });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

router.post('/health-logs/:id/doses', async (req, res, next) => {
  try {
    const { id } = req.params;
    const parsed = doseCreateSchema.safeParse(req.body || {});
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const dose = await prisma.medicationDose.create({
      data: {
        health_log_id: id,
        status: parsed.data.status,
        administered_at: parsed.data.administered_at
          ? new Date(parsed.data.administered_at)
          : new Date(),
      },
    });
    res.status(201).json(dose);
  } catch (err) {
    next(err);
  }
});

export default router;
