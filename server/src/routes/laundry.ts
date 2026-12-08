import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { computeQueuePositions } from '../paradigms/fp/calculations.js';
import { WashingMachineEntity } from '../paradigms/oop/entities.js';
import { advanceOrCancelQueueWorkflow, joinLaundryQueueWorkflow } from '../paradigms/procedural/workflows.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const createMachineSchema = z.object({
  name: z.string().min(2).max(60),
  blockId: z.string().min(1),
  location: z.string().min(2).max(80),
  cycleMinutes: z.number().int().min(15).max(120).default(45),
  graceMinutes: z.number().int().min(5).max(30).default(10),
});

const updateMachineSchema = z.object({
  status: z.enum(['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'OUT_OF_ORDER']).optional(),
  cycleMinutes: z.number().int().min(15).max(120).optional(),
  graceMinutes: z.number().int().min(5).max(30).optional(),
});

router.get('/machines', authenticate, async (req, res, next) => {
  try {
    const machines = await prisma.washingMachine.findMany({
      include: {
        block: true,
        queueEntries: {
          where: { status: { in: ['ACTIVE', 'WAITING'] } },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                studentProfile: { select: { room: { select: { roomNumber: true } } } },
              },
            },
          },
          orderBy: { position: 'asc' },
        },
      },
      orderBy: { name: 'asc' },
    });

    const formatted = machines.map((m) => {
      const positioned = computeQueuePositions(m.queueEntries, m.cycleMinutes);
      const entity = new WashingMachineEntity(m.id, m.name, m.status, m.cycleMinutes, positioned.length);
      return {
        id: m.id,
        name: m.name,
        blockId: m.blockId,
        blockName: m.block.name,
        blockCode: m.block.code,
        location: m.location,
        status: m.status,
        cycleMinutes: m.cycleMinutes,
        graceMinutes: m.graceMinutes,
        availabilityLabel: entity.describeAvailability(),
        isOperational: entity.isOperational(),
        queue: positioned.map((p) => ({
          id: p.item.id,
          userId: p.item.userId,
          residentName: p.item.user.fullName,
          roomNumber: p.item.user.studentProfile?.room?.roomNumber ?? '—',
          status: p.item.status,
          position: p.position,
          estimatedWaitMinutes: p.estimatedWaitMinutes,
          joinedAt: p.item.joinedAt,
          startedAt: p.item.startedAt,
          notes: p.item.notes,
        })),
      };
    });

    const history = await prisma.queueHistory.findMany({
      where: req.user!.role === 'ADMIN' ? {} : { userId: req.user!.id },
      include: { machine: { select: { name: true } }, user: { select: { fullName: true } } },
      orderBy: { createdAt: 'desc' },
      take: 15,
    });

    res.json({ machines: formatted, history });
  } catch (err) {
    next(err);
  }
});

router.post('/machines/:id/join', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const notes = typeof req.body?.notes === 'string' ? req.body.notes : '';
    const entry = await joinLaundryQueueWorkflow({
      machineId: String(req.params.id),
      userId: req.user!.id,
      notes,
    });
    res.status(201).json({ entry });
  } catch (err) {
    next(err);
  }
});

router.post('/entries/:id/cancel', authenticate, async (req, res, next) => {
  try {
    await advanceOrCancelQueueWorkflow({
      entryId: String(req.params.id),
      actorId: req.user!.id,
      actorRole: req.user!.role,
      outcome: 'CANCELLED',
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/entries/:id/complete', authenticate, async (req, res, next) => {
  try {
    await advanceOrCancelQueueWorkflow({
      entryId: String(req.params.id),
      actorId: req.user!.id,
      actorRole: req.user!.role,
      outcome: 'COMPLETED',
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/entries/:id/admin-action', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const action = z.enum(['COMPLETED', 'NO_SHOW', 'REMOVED_BY_ADMIN']).parse(req.body.action);
    await advanceOrCancelQueueWorkflow({
      entryId: String(req.params.id),
      actorId: req.user!.id,
      actorRole: 'ADMIN',
      outcome: action,
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: `LAUNDRY_${action}`,
      entityType: 'QueueEntry',
      entityId: String(req.params.id),
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/machines/:id/report-fault', authenticate, async (req, res, next) => {
  try {
    const machine = await prisma.washingMachine.findUnique({ where: { id: String(req.params.id) } });
    if (!machine) {
      res.status(404).json({ error: 'Machine not found.' });
      return;
    }
    const description = z.string().min(5).max(500).parse(req.body.description);
    const ticketNumber = `HP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const complaint = await prisma.complaint.create({
      data: {
        ticketNumber,
        userId: req.user!.id,
        category: 'LAUNDRY',
        title: `Laundry Fault: ${machine.name}`,
        description,
        location: machine.location,
        priority: 'HIGH',
        slaDueAt: new Date(Date.now() + 12 * 3600000),
      },
    });
    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

router.post('/machines', authenticate, requireRole('ADMIN'), validateBody(createMachineSchema), async (req, res, next) => {
  try {
    const machine = await prisma.washingMachine.create({ data: req.body });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'MACHINE_CREATED',
      entityType: 'WashingMachine',
      entityId: machine.id,
      details: { name: machine.name },
    });
    res.status(201).json({ machine });
  } catch (err) {
    next(err);
  }
});

router.patch('/machines/:id', authenticate, requireRole('ADMIN'), validateBody(updateMachineSchema), async (req, res, next) => {
  try {
    const machine = await prisma.washingMachine.update({
      where: { id: String(req.params.id) },
      data: req.body,
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'MACHINE_UPDATED',
      entityType: 'WashingMachine',
      entityId: machine.id,
      details: req.body,
    });
    res.json({ machine });
  } catch (err) {
    next(err);
  }
});

export default router;
