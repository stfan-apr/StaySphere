import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const contactSchema = z.object({
  roleTitle: z.string().min(2).max(80),
  name: z.string().min(2).max(80),
  extensionOrLabel: z.string().min(3).max(120),
  availability: z.string().min(2).max(80),
  location: z.string().min(2).max(100),
  verified: z.boolean().default(true),
  notes: z.string().max(300).default(''),
});

const concernSchema = z.object({
  title: z.string().min(4).max(120),
  location: z.string().min(2).max(120),
  description: z.string().min(8).max(800),
  severity: z.enum(['LOW', 'MEDIUM', 'HIGH']).default('MEDIUM'),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const [contacts, concerns, emergencyNotices] = await Promise.all([
      prisma.safetyContact.findMany({ orderBy: { roleTitle: 'asc' } }),
      prisma.safetyConcern.findMany({
        where: req.user!.role === 'ADMIN' ? {} : { userId: req.user!.id },
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notice.findMany({
        where: { isEmergency: true },
        orderBy: { publishAt: 'desc' },
        take: 5,
      }),
    ]);

    res.json({
      disclaimer:
        'StaySphere is a campus information and concern-logging portal, NOT an emergency dispatch service. In immediate danger, contact local official emergency services or campus security directly.',
      contacts,
      concerns,
      emergencyNotices,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/contacts', authenticate, requireRole('ADMIN'), validateBody(contactSchema), async (req, res, next) => {
  try {
    const contact = await prisma.safetyContact.create({
      data: { ...req.body, verifiedAt: req.body.verified ? new Date() : null },
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'SAFETY_CONTACT_CREATED',
      entityType: 'SafetyContact',
      entityId: contact.id,
    });
    res.status(201).json({ contact });
  } catch (err) {
    next(err);
  }
});

router.patch('/contacts/:id', authenticate, requireRole('ADMIN'), validateBody(contactSchema.partial()), async (req, res, next) => {
  try {
    const contact = await prisma.safetyContact.update({
      where: { id: String(req.params.id) },
      data: { ...req.body, verifiedAt: req.body.verified ? new Date() : undefined },
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'SAFETY_CONTACT_UPDATED',
      entityType: 'SafetyContact',
      entityId: contact.id,
    });
    res.json({ contact });
  } catch (err) {
    next(err);
  }
});

router.post('/concerns', authenticate, validateBody(concernSchema), async (req, res, next) => {
  try {
    const concern = await prisma.safetyConcern.create({
      data: { ...req.body, userId: req.user!.id },
    });
    res.status(201).json({ concern });
  } catch (err) {
    next(err);
  }
});

router.patch('/concerns/:id', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const status = z.enum(['REPORTED', 'ACKNOWLEDGED', 'RESOLVED']).parse(req.body.status);
    const concern = await prisma.safetyConcern.update({
      where: { id: String(req.params.id) },
      data: { status },
    });
    res.json({ concern });
  } catch (err) {
    next(err);
  }
});

export default router;
