import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { safeImageUpload } from '../middleware/upload.js';
import { computeLostFoundMatchScore } from '../paradigms/fp/calculations.js';
import { recordAuditLog } from '../utils/audit.js';
import { sanitizeString } from '../utils/sanitize.js';

const router = Router();

const itemSchema = z.object({
  type: z.enum(['LOST', 'FOUND']),
  title: z.string().min(3).max(100),
  category: z.string().min(2).max(40),
  description: z.string().min(6).max(600),
  location: z.string().min(2).max(120),
  itemDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const items = await prisma.lostFoundItem.findMany({
      where: req.user!.role === 'ADMIN' ? {} : { moderationStatus: 'APPROVED' },
      include: {
        reporter: { select: { id: true, fullName: true } }, // No email/phone exposed!
        claims: {
          include: { claimant: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Compute suggested possible matches (opposite type, >= 40% match score)
    const enriched = items.map((item) => {
      const suggestions = items
        .filter((other) => other.id !== item.id && other.status === 'OPEN')
        .map((other) => ({
          id: other.id,
          type: other.type,
          title: other.title,
          location: other.location,
          itemDate: other.itemDate,
          score: computeLostFoundMatchScore(item, other),
        }))
        .filter((m) => m.score >= 35)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

      return {
        ...item,
        possibleMatches: suggestions,
        matchDisclaimer: 'Possible matches are automated suggestions requiring human confirmation.',
      };
    });

    res.json({ items: enriched });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, safeImageUpload.single('image'), async (req, res, next) => {
  try {
    const parsed = itemSchema.parse({
      type: req.body.type,
      title: sanitizeString(String(req.body.title ?? '')),
      category: sanitizeString(String(req.body.category ?? 'OTHER')),
      description: sanitizeString(String(req.body.description ?? '')),
      location: sanitizeString(String(req.body.location ?? '')),
      itemDate: String(req.body.itemDate ?? new Date().toISOString().slice(0, 10)),
    });

    const item = await prisma.lostFoundItem.create({
      data: {
        ...parsed,
        imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
        reporterId: req.user!.id,
      },
    });
    res.status(201).json({ item });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/claims', authenticate, async (req, res, next) => {
  try {
    const proofDescription = z.string().min(6).max(500).parse(req.body.proofDescription);
    const item = await prisma.lostFoundItem.findUnique({ where: { id: String(req.params.id) } });
    if (!item) {
      res.status(404).json({ error: 'Item not found.' });
      return;
    }

    const claim = await prisma.lostFoundClaim.create({
      data: {
        itemId: item.id,
        claimantId: req.user!.id,
        proofDescription,
      },
    });
    res.status(201).json({ claim });
  } catch (err) {
    next(err);
  }
});

router.patch('/claims/:claimId', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(['VERIFIED', 'REJECTED']),
        reviewNote: z.string().max(300).optional(),
      })
      .parse(req.body);

    const claim = await prisma.$transaction(async (tx) => {
      const updated = await tx.lostFoundClaim.update({
        where: { id: String(req.params.claimId) },
        data: {
          status: body.status,
          reviewNote: body.reviewNote ?? '',
          reviewedById: req.user!.id,
        },
        include: { item: true },
      });
      if (body.status === 'VERIFIED') {
        await tx.lostFoundItem.update({
          where: { id: updated.itemId },
          data: { status: 'RESOLVED' },
        });
        await tx.notification.create({
          data: {
            userId: updated.claimantId,
            title: 'Lost & Found Claim Verified',
            message: `Your claim for "${updated.item.title}" was verified. Collect at the Warden Reception Desk.`,
            category: 'SYSTEM',
            link: '/student/lost-found',
          },
        });
      }
      return updated;
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: `LOST_FOUND_CLAIM_${body.status}`,
      entityType: 'LostFoundClaim',
      entityId: claim.id,
    });
    res.json({ claim });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/moderate', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(['OPEN', 'MATCHED', 'CLAIMED', 'RESOLVED']).optional(),
        moderationStatus: z.enum(['PENDING', 'APPROVED', 'ARCHIVED']).optional(),
      })
      .parse(req.body);
    const item = await prisma.lostFoundItem.update({
      where: { id: String(req.params.id) },
      data: body,
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'LOST_FOUND_MODERATED',
      entityType: 'LostFoundItem',
      entityId: item.id,
      details: body,
    });
    res.json({ item });
  } catch (err) {
    next(err);
  }
});

export default router;
