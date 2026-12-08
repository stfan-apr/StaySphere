import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { estimateMealDemand } from '../paradigms/fp/calculations.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const menuSchema = z.object({
  dayOfWeek: z.enum(['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY']),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  items: z.array(z.string().min(1)).min(1),
  caloriesEst: z.number().int().min(100).max(2000).default(650),
  isSpecial: z.boolean().default(false),
});

const attendanceSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  attending: z.boolean(),
});

const feedbackSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mealType: z.enum(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER']),
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(400).default(''),
  wasteGramsEst: z.number().int().min(0).max(1000).default(0),
});

router.get('/menu', authenticate, async (_req, res, next) => {
  try {
    const menus = await prisma.messMenu.findMany();
    res.json({
      menus: menus.map((m) => ({
        ...m,
        items: JSON.parse(m.itemsJson) as string[],
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.put('/menu', authenticate, requireRole('ADMIN', 'STAFF'), validateBody(menuSchema), async (req, res, next) => {
  try {
    const { dayOfWeek, mealType, items, caloriesEst, isSpecial } = req.body;
    const menu = await prisma.messMenu.upsert({
      where: { dayOfWeek_mealType: { dayOfWeek, mealType } },
      update: { itemsJson: JSON.stringify(items), caloriesEst, isSpecial },
      create: { dayOfWeek, mealType, itemsJson: JSON.stringify(items), caloriesEst, isSpecial },
    });
    if (req.user!.role === 'ADMIN') {
      await recordAuditLog({
        actorId: req.user!.id,
        action: 'MESS_MENU_UPDATED',
        entityType: 'MessMenu',
        entityId: menu.id,
        details: { dayOfWeek, mealType },
      });
    }
    res.json({ menu: { ...menu, items } });
  } catch (err) {
    next(err);
  }
});

router.get('/attendance/mine', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().slice(0, 10);
    const records = await prisma.mealAttendance.findMany({
      where: { userId: req.user!.id, date },
    });
    res.json({ date, records });
  } catch (err) {
    next(err);
  }
});

router.post('/attendance', authenticate, requireRole('STUDENT'), validateBody(attendanceSchema), async (req, res, next) => {
  try {
    const { date, mealType, attending } = req.body;
    const record = await prisma.mealAttendance.upsert({
      where: { userId_date_mealType: { userId: req.user!.id, date, mealType } },
      update: { attending },
      create: { userId: req.user!.id, date, mealType, attending },
    });
    res.json({ record });
  } catch (err) {
    next(err);
  }
});

// Aggregate-only demand & attendance analytics (NEVER exposes individual student attendance!)
router.get('/analytics', authenticate, requireRole('ADMIN', 'STAFF'), async (_req, res, next) => {
  try {
    const [totalResidents, attendances, feedbacks] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT', isActive: true } }),
      prisma.mealAttendance.findMany({ where: { attending: true } }),
      prisma.foodFeedback.findMany({ orderBy: { createdAt: 'desc' }, take: 30 }),
    ]);

    const mealTypes = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'];
    const forecasts = mealTypes.map((mealType) => {
      const byDate = attendances
        .filter((a) => a.mealType === mealType)
        .reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.date]: (acc[a.date] ?? 0) + 1 }), {});
      const counts = Object.values(byDate);
      return {
        mealType,
        ...estimateMealDemand(counts, totalResidents),
      };
    });

    const avgRating =
      feedbacks.length > 0
        ? Math.round((feedbacks.reduce((s, f) => s + f.rating, 0) / feedbacks.length) * 10) / 10
        : 0;
    const avgWasteGrams =
      feedbacks.length > 0
        ? Math.round(feedbacks.reduce((s, f) => s + f.wasteGramsEst, 0) / feedbacks.length)
        : 0;

    res.json({
      privacyNote: 'Individual student meal attendance is never exposed; aggregate totals only.',
      totalResidents,
      forecasts,
      avgRating,
      avgWasteGrams,
      recentFeedback: feedbacks.map((f) => ({
        id: f.id,
        date: f.date,
        mealType: f.mealType,
        rating: f.rating,
        comment: f.comment,
        wasteGramsEst: f.wasteGramsEst,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/feedback', authenticate, async (_req, res, next) => {
  try {
    const feedbacks = await prisma.foodFeedback.findMany({
      orderBy: { createdAt: 'desc' },
      take: 25,
      select: { id: true, date: true, mealType: true, rating: true, comment: true, wasteGramsEst: true, createdAt: true },
    });
    res.json({ feedbacks });
  } catch (err) {
    next(err);
  }
});

router.post('/feedback', authenticate, validateBody(feedbackSchema), async (req, res, next) => {
  try {
    const feedback = await prisma.foodFeedback.create({
      data: { ...req.body, userId: req.user!.id },
    });
    res.status(201).json({ feedback });
  } catch (err) {
    next(err);
  }
});

export default router;
