import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { registerParcelWorkflow } from '../paradigms/procedural/workflows.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const createParcelSchema = z.object({
  trackingCode: z.string().min(3).max(40),
  userId: z.string().min(1),
  courier: z.string().min(2).max(60),
  description: z.string().min(3).max(200),
  shelfLocation: z.string().min(2).max(80),
  notes: z.string().max(300).optional(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const parcels = await prisma.parcel.findMany({
      where: req.user!.role === 'STUDENT' ? { userId: req.user!.id } : {},
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            studentProfile: { select: { studentCode: true, room: { select: { roomNumber: true } } } },
          },
        },
        history: {
          include: { actor: { select: { fullName: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ parcels });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole('ADMIN', 'STAFF'), validateBody(createParcelSchema), async (req, res, next) => {
  try {
    const parcel = await registerParcelWorkflow({
      ...req.body,
      actorId: req.user!.id,
    });
    res.status(201).json({ parcel });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', authenticate, requireRole('ADMIN', 'STAFF'), async (req, res, next) => {
  try {
    const status = z.enum(['ARRIVED', 'NOTIFIED', 'READY_FOR_PICKUP', 'COLLECTED']).parse(req.body.status);
    const parcel = await prisma.$transaction(async (tx) => {
      const updated = await tx.parcel.update({
        where: { id: String(req.params.id) },
        data: {
          status,
          collectedAt: status === 'COLLECTED' ? new Date() : null,
        },
      });
      await tx.parcelHistory.create({
        data: {
          parcelId: updated.id,
          status,
          actorId: req.user!.id,
          note: `Status updated to ${status.replace(/_/g, ' ')}.`,
        },
      });
      return updated;
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: `PARCEL_${status}`,
      entityType: 'Parcel',
      entityId: parcel.id,
    });
    res.json({ parcel });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/confirm-collection', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const existing = await prisma.parcel.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      res.status(404).json({ error: 'Parcel not found.' });
      return;
    }
    if (existing.userId !== req.user!.id) {
      res.status(403).json({ error: 'You can only confirm your own parcel.' });
      return;
    }
    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.parcel.update({
        where: { id: existing.id },
        data: { status: 'COLLECTED', collectedAt: new Date() },
      });
      await tx.parcelHistory.create({
        data: {
          parcelId: existing.id,
          status: 'COLLECTED',
          actorId: req.user!.id,
          note: 'Collection confirmed by resident.',
        },
      });
      return p;
    });
    res.json({ parcel: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
