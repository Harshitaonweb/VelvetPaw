import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';

const router = Router();

router.get('/pets/:petId/vet-summary', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const pet = await prisma.pet.findUnique({ where: { id: petId } });
    if (!pet) {
      res.status(404).json({ error: 'Pet not found' });
      return;
    }

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const [weights6m, allWeights, careEvents, healthLogs] = await Promise.all([
      prisma.weightLog.findMany({
        where: { pet_id: petId, recorded_at: { gte: sixMonthsAgo } },
        orderBy: { recorded_at: 'asc' },
      }),
      prisma.weightLog.findMany({
        where: { pet_id: petId },
        orderBy: { recorded_at: 'desc' },
        take: 30,
      }),
      prisma.careEvent.findMany({
        where: { pet_id: petId },
        orderBy: [{ next_due_date: 'asc' }, { date_given: 'desc' }],
      }),
      prisma.healthLog.findMany({
        where: { pet_id: petId },
        include: { doses: { orderBy: { administered_at: 'desc' }, take: 5 } },
        orderBy: { logged_at: 'desc' },
      }),
    ]);

    const latestWeight = allWeights[0] ?? null;
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const baselineWeights = allWeights.filter(
      (w, idx) => idx > 0 && w.recorded_at >= thirtyDaysAgo
    );
    const referenceWeights = baselineWeights.length > 0 ? baselineWeights : allWeights.slice(1, 5);
    let driftPercent = 0;
    let rollingAvgKg: number | null = null;
    if (latestWeight && referenceWeights.length > 0) {
      rollingAvgKg =
        referenceWeights.reduce((sum, w) => sum + w.weight_kg, 0) / referenceWeights.length;
      driftPercent = Number(
        (((latestWeight.weight_kg - rollingAvgKg) / rollingAvgKg) * 100).toFixed(1)
      );
    }

    res.json({
      generatedAt: new Date().toISOString(),
      pet,
      latestWeight,
      weightDrift: {
        rollingAvgKg: rollingAvgKg ? Number(rollingAvgKg.toFixed(2)) : null,
        driftPercent,
        isSignificant: Math.abs(driftPercent) >= 5,
      },
      weights6m,
      careEvents,
      activeMedications: healthLogs.filter((l) => l.log_type === 'MEDICATION' && l.is_active_med),
      recentSymptoms: healthLogs.filter((l) => l.log_type === 'SYMPTOM').slice(0, 10),
      recentDiet: healthLogs.filter((l) => l.log_type === 'DIET').slice(0, 10),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/pets/:petId/export', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const pet = await prisma.pet.findUnique({
      where: { id: petId },
      include: {
        weight_logs: { orderBy: { recorded_at: 'asc' } },
        care_events: { orderBy: { date_given: 'asc' } },
        health_logs: {
          orderBy: { logged_at: 'asc' },
          include: { doses: { orderBy: { administered_at: 'asc' } } },
        },
      },
    });

    if (!pet) {
      res.status(404).json({ error: 'Pet not found' });
      return;
    }

    const payload = {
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
      weight_logs: pet.weight_logs,
      care_events: pet.care_events,
      health_logs: pet.health_logs,
    };

    if (req.query.download === '1') {
      const slug = pet.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      res.setHeader('Content-Disposition', `attachment; filename="velvetpaw-${slug}-backup.json"`);
    }
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

const importBackupSchema = z.object({
  pet: z.object({
    name: z.string().min(1),
    species: z.string().default('cat'),
    breed: z.string().nullable().optional(),
    dob: z.string(),
    microchip_id: z.string().nullable().optional(),
    target_weight_min_kg: z.number().nullable().optional(),
    target_weight_max_kg: z.number().nullable().optional(),
    avatar_url: z.string().nullable().optional(),
  }),
  weight_logs: z
    .array(
      z.object({
        recorded_at: z.string(),
        weight_kg: z.number(),
        note: z.string().nullable().optional(),
      })
    )
    .default([]),
  care_events: z
    .array(
      z.object({
        category: z.string(),
        title: z.string(),
        date_given: z.string(),
        next_due_date: z.string().nullable().optional(),
        clinic_name: z.string().nullable().optional(),
        notes: z.string().nullable().optional(),
      })
    )
    .default([]),
  health_logs: z
    .array(
      z.object({
        log_type: z.string(),
        title: z.string(),
        dosage_or_detail: z.string().nullable().optional(),
        frequency: z.string().nullable().optional(),
        is_active_med: z.boolean().default(false),
        photo_url: z.string().nullable().optional(),
        logged_at: z.string(),
        doses: z
          .array(
            z.object({
              administered_at: z.string(),
              status: z.string(),
            })
          )
          .optional()
          .default([]),
      })
    )
    .default([]),
});

router.post('/pets/:petId/import', async (req, res, next) => {
  try {
    const { petId } = req.params;
    const parsed = importBackupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }

    const data = parsed.data;
    const existing = await prisma.pet.findUnique({ where: { id: petId } });
    if (!existing) {
      res.status(404).json({ error: 'Pet not found' });
      return;
    }

    await prisma.$transaction(async (tx) => {
      await tx.pet.update({
        where: { id: petId },
        data: {
          name: data.pet.name,
          species: data.pet.species,
          breed: data.pet.breed ?? null,
          dob: new Date(data.pet.dob),
          microchip_id: data.pet.microchip_id ?? null,
          target_weight_min_kg: data.pet.target_weight_min_kg ?? null,
          target_weight_max_kg: data.pet.target_weight_max_kg ?? null,
          avatar_url: data.pet.avatar_url ?? existing.avatar_url,
        },
      });

      await tx.weightLog.deleteMany({ where: { pet_id: petId } });
      await tx.careEvent.deleteMany({ where: { pet_id: petId } });
      await tx.healthLog.deleteMany({ where: { pet_id: petId } });

      if (data.weight_logs.length > 0) {
        await tx.weightLog.createMany({
          data: data.weight_logs.map((w) => ({
            pet_id: petId,
            recorded_at: new Date(w.recorded_at),
            weight_kg: w.weight_kg,
            note: w.note ?? null,
          })),
        });
      }

      if (data.care_events.length > 0) {
        await tx.careEvent.createMany({
          data: data.care_events.map((c) => ({
            pet_id: petId,
            category: c.category,
            title: c.title,
            date_given: new Date(c.date_given),
            next_due_date: c.next_due_date ? new Date(c.next_due_date) : null,
            clinic_name: c.clinic_name ?? null,
            notes: c.notes ?? null,
          })),
        });
      }

      for (const h of data.health_logs) {
        const createdLog = await tx.healthLog.create({
          data: {
            pet_id: petId,
            log_type: h.log_type,
            title: h.title,
            dosage_or_detail: h.dosage_or_detail ?? null,
            frequency: h.frequency ?? null,
            is_active_med: h.is_active_med,
            photo_url: h.photo_url ?? null,
            logged_at: new Date(h.logged_at),
          },
        });
        if (h.doses.length > 0) {
          await tx.medicationDose.createMany({
            data: h.doses.map((d) => ({
              health_log_id: createdLog.id,
              administered_at: new Date(d.administered_at),
              status: d.status,
            })),
          });
        }
      }
    });

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
