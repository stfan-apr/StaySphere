import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const listingSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(6).max(600),
  category: z.enum(['BOOKS', 'CALCULATORS', 'STATIONERY', 'ELECTRONICS', 'SPORTS', 'UMBRELLAS', 'ESSENTIALS', 'OTHER']),
  listingType: z.enum(['SELL', 'EXCHANGE', 'BORROW', 'DONATE', 'REQUEST']),
  priceInr: z.number().int().min(0).max(50000).default(0),
  condition: z.enum(['NEW', 'LIKE_NEW', 'GOOD', 'FAIR']).default('GOOD'),
  handoverSpot: z.string().min(2).max(100).default('Main Reception Desk'),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const listings = await prisma.marketplaceListing.findMany({
      where: req.user!.role === 'ADMIN' ? {} : { moderationStatus: 'APPROVED', status: { not: 'REMOVED' } },
      include: {
        seller: {
          select: {
            id: true,
            fullName: true,
            studentProfile: { select: { room: { select: { floor: { select: { block: { select: { code: true } } } } } } } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      listings,
      safetyGuidance: 'Meet at well-lit hostel handover spots (Reception Desk or Courtyard). StaySphere does not process online payments.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, validateBody(listingSchema), async (req, res, next) => {
  try {
    const listing = await prisma.marketplaceListing.create({
      data: { ...req.body, sellerId: req.user!.id },
    });
    res.status(201).json({ listing });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, async (req, res, next) => {
  try {
    const existing = await prisma.marketplaceListing.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (req.user!.role !== 'ADMIN' && existing.sellerId !== req.user!.id) {
      res.status(403).json({ error: 'You can only manage your own listings.' });
      return;
    }

    const body = z
      .object({
        status: z.enum(['ACTIVE', 'RESERVED', 'COMPLETED', 'REMOVED']).optional(),
        moderationStatus: z.enum(['APPROVED', 'FLAGGED', 'REMOVED']).optional(),
      })
      .parse(req.body);

    const data: Record<string, string> = {};
    if (body.status) data.status = body.status;
    if (body.moderationStatus && req.user!.role === 'ADMIN') data.moderationStatus = body.moderationStatus;

    const updated = await prisma.marketplaceListing.update({
      where: { id: existing.id },
      data,
    });

    if (req.user!.role === 'ADMIN') {
      await recordAuditLog({
        actorId: req.user!.id,
        action: 'MARKETPLACE_MODERATED',
        entityType: 'MarketplaceListing',
        entityId: updated.id,
        details: data,
      });
    }
    res.json({ listing: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
