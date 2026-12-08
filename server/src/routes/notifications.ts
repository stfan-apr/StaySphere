import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';

const router = Router();

const reminderSchema = z.object({
  title: z.string().min(2).max(140),
  dueAt: z.string(),
  category: z.string().min(2).max(40).default('PERSONAL'),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const [notifications, reminders] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user!.id },
        orderBy: { createdAt: 'desc' },
        take: 40,
      }),
      prisma.reminder.findMany({
        where: { userId: req.user!.id },
        orderBy: [{ isCompleted: 'asc' }, { dueAt: 'asc' }],
      }),
    ]);
    res.json({ notifications, reminders });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/read', authenticate, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { id: String(req.params.id), userId: req.user!.id },
      data: { isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/read-all', authenticate, async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id },
      data: { isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/history', authenticate, async (req, res, next) => {
  try {
    await prisma.notification.deleteMany({
      where: { userId: req.user!.id, isRead: true },
    });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

router.post('/reminders', authenticate, validateBody(reminderSchema), async (req, res, next) => {
  try {
    const reminder = await prisma.reminder.create({
      data: {
        userId: req.user!.id,
        title: req.body.title,
        dueAt: new Date(req.body.dueAt),
        category: req.body.category,
      },
    });
    res.status(201).json({ reminder });
  } catch (err) {
    next(err);
  }
});

router.patch('/reminders/:id/toggle', authenticate, async (req, res, next) => {
  try {
    const existing = await prisma.reminder.findUnique({ where: { id: String(req.params.id) } });
    if (!existing || existing.userId !== req.user!.id) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }
    const updated = await prisma.reminder.update({
      where: { id: existing.id },
      data: { isCompleted: !existing.isCompleted },
    });
    res.json({ reminder: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/activity/mine', authenticate, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [bookings, queues, complaints, parcels, events] = await Promise.all([
      prisma.booking.findMany({ where: { userId }, include: { facility: true }, orderBy: { createdAt: 'desc' }, take: 10 }),
      prisma.queueHistory.findMany({ where: { userId }, include: { machine: true }, orderBy: { createdAt: 'desc' }, take: 10 }),
      prisma.complaint.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 }),
      prisma.parcel.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 }),
      prisma.eventRegistration.findMany({ where: { userId }, include: { event: true }, orderBy: { registeredAt: 'desc' }, take: 10 }),
    ]);
    res.json({ bookings, queues, complaints, parcels, events });
  } catch (err) {
    next(err);
  }
});

export default router;
