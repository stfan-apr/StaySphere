import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { domainEvents } from '../paradigms/events/eventBus.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const noticeSchema = z.object({
  title: z.string().min(3).max(140),
  body: z.string().min(6).max(2000),
  category: z.enum(['IMPORTANT', 'GENERAL', 'ACADEMIC', 'HOSTEL', 'MAINTENANCE', 'EVENT', 'EMERGENCY']),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'CRITICAL']).default('NORMAL'),
  targetScope: z.enum(['ALL', 'BLOCK', 'FLOOR', 'ROOM']).default('ALL'),
  targetBlockId: z.string().nullable().optional(),
  targetFloor: z.number().int().nullable().optional(),
  targetRoom: z.string().nullable().optional(),
  requiresAck: z.boolean().default(false),
  isEmergency: z.boolean().default(false),
  expiresAt: z.string().nullable().optional(),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const notices = await prisma.notice.findMany({
      include: {
        author: { select: { fullName: true, role: true } },
        targetBlock: { select: { id: true, name: true, code: true } },
        acks: { select: { userId: true, acknowledgedAt: true } },
      },
      orderBy: [{ isEmergency: 'desc' }, { publishAt: 'desc' }],
    });

    let studentBlockId: string | null = null;
    let studentFloor: number | null = null;
    let studentRoom: string | null = null;

    if (req.user!.role === 'STUDENT') {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: req.user!.id },
        include: { room: { include: { floor: true } } },
      });
      studentBlockId = profile?.room?.floor?.blockId ?? null;
      studentFloor = profile?.room?.floor?.floorNumber ?? null;
      studentRoom = profile?.room?.roomNumber ?? null;
    }

    const visible = notices.filter((n) => {
      if (req.user!.role === 'ADMIN') return true;
      if (n.expiresAt && new Date(n.expiresAt) < new Date()) return false;
      if (n.targetScope === 'ALL') return true;
      if (n.targetScope === 'BLOCK') return !n.targetBlockId || n.targetBlockId === studentBlockId;
      if (n.targetScope === 'FLOOR') return (!n.targetBlockId || n.targetBlockId === studentBlockId) && (!n.targetFloor || n.targetFloor === studentFloor);
      if (n.targetScope === 'ROOM') return !n.targetRoom || n.targetRoom === studentRoom;
      return true;
    });

    res.json({
      notices: visible.map((n) => ({
        ...n,
        ackCount: n.acks.length,
        acknowledgedByMe: n.acks.some((a) => a.userId === req.user!.id),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole('ADMIN'), validateBody(noticeSchema), async (req, res, next) => {
  try {
    const data = req.body;
    const notice = await prisma.notice.create({
      data: {
        title: data.title,
        body: data.body,
        category: data.isEmergency ? 'EMERGENCY' : data.category,
        priority: data.isEmergency ? 'CRITICAL' : data.priority,
        targetScope: data.targetScope,
        targetBlockId: data.targetBlockId || null,
        targetFloor: data.targetFloor ?? null,
        targetRoom: data.targetRoom || null,
        requiresAck: data.isEmergency ? true : data.requiresAck,
        isEmergency: data.isEmergency,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        authorId: req.user!.id,
      },
    });

    if (notice.isEmergency) {
      domainEvents.publish('EMERGENCY_PUBLISHED', {
        noticeId: notice.id,
        title: notice.title,
        actorId: req.user!.id,
      });
    } else {
      await recordAuditLog({
        actorId: req.user!.id,
        action: 'NOTICE_PUBLISHED',
        entityType: 'Notice',
        entityId: notice.id,
        details: { title: notice.title, targetScope: notice.targetScope },
      });
    }

    res.status(201).json({ notice });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/acknowledge', authenticate, async (req, res, next) => {
  try {
    const ack = await prisma.noticeAcknowledgement.upsert({
      where: { noticeId_userId: { noticeId: String(req.params.id), userId: req.user!.id } },
      update: {},
      create: { noticeId: String(req.params.id), userId: req.user!.id },
    });
    res.json({ ack });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    await prisma.notice.delete({ where: { id: String(req.params.id) } });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'NOTICE_DELETED',
      entityType: 'Notice',
      entityId: String(req.params.id),
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
