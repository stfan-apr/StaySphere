import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const resourceSchema = z.object({
  name: z.string().min(2).max(80),
  category: z.enum(['REFRIGERATOR', 'WATER_DISPENSER', 'IRONING_STATION', 'EQUIPMENT', 'OTHER']),
  blockId: z.string().min(1),
  location: z.string().min(2).max(100),
  status: z.enum(['OPERATIONAL', 'BUSY', 'MAINTENANCE', 'OUT_OF_ORDER']).default('OPERATIONAL'),
  usageRules: z.string().min(4).max(400),
});

router.get('/', authenticate, async (_req, res, next) => {
  try {
    const resources = await prisma.sharedResource.findMany({
      include: { block: { select: { id: true, name: true, code: true } } },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
    res.json({ resources });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole('ADMIN'), validateBody(resourceSchema), async (req, res, next) => {
  try {
    const resource = await prisma.sharedResource.create({ data: req.body });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'RESOURCE_CREATED',
      entityType: 'SharedResource',
      entityId: resource.id,
      details: { name: resource.name },
    });
    res.status(201).json({ resource });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, requireRole('ADMIN'), validateBody(resourceSchema.partial()), async (req, res, next) => {
  try {
    const resource = await prisma.sharedResource.update({
      where: { id: String(req.params.id) },
      data: {
        ...req.body,
        ...(req.body.status === 'OPERATIONAL' ? { lastServicedAt: new Date() } : {}),
      },
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'RESOURCE_UPDATED',
      entityType: 'SharedResource',
      entityId: resource.id,
      details: req.body,
    });
    res.json({ resource });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/report-issue', authenticate, async (req, res, next) => {
  try {
    const resource = await prisma.sharedResource.findUnique({ where: { id: String(req.params.id) } });
    if (!resource) {
      res.status(404).json({ error: 'Shared resource not found.' });
      return;
    }
    const description = z.string().min(5).max(400).parse(req.body.description);
    const ticketNumber = `HP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const complaint = await prisma.complaint.create({
      data: {
        ticketNumber,
        userId: req.user!.id,
        category: 'OTHER',
        title: `Shared Resource Issue: ${resource.name}`,
        description,
        location: resource.location,
        priority: 'MEDIUM',
        slaDueAt: new Date(Date.now() + 24 * 3600000),
      },
    });
    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

export default router;
