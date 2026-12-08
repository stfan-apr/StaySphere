import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { calculateSustainabilityScore } from '../paradigms/fp/calculations.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const readingSchema = z.object({
  blockId: z.string().min(1),
  utilityType: z.enum(['WATER_LITERS', 'ELECTRICITY_KWH']),
  readingValue: z.number().positive(),
  periodLabel: z.string().min(4).max(20),
  readingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sourceType: z.enum(['VERIFIED_MANUAL', 'DEMO_BASELINE']).default('VERIFIED_MANUAL'),
  notes: z.string().max(300).default(''),
});

const ecoReportSchema = z.object({
  category: z.enum(['LEAKING_TAP', 'OVERFLOWING_TANK', 'FAULTY_LIGHT_FAN', 'ELECTRICITY_WASTE']),
  location: z.string().min(2).max(120),
  description: z.string().min(5).max(500),
});

const challengeSchema = z.object({
  title: z.string().min(3).max(100),
  description: z.string().min(5).max(500),
  targetMetric: z.string().min(2).max(100),
  pointsReward: z.number().int().min(10).max(500).default(50),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

router.get('/overview', authenticate, async (req, res, next) => {
  try {
    const [readings, challenges, ecoReports, blocks] = await Promise.all([
      prisma.utilityReading.findMany({
        include: { block: true, verifiedBy: { select: { fullName: true } } },
        orderBy: [{ periodLabel: 'asc' }, { blockId: 'asc' }],
      }),
      prisma.sustainabilityChallenge.findMany({
        include: { participants: true },
        orderBy: { startDate: 'desc' },
      }),
      prisma.ecoReport.findMany({
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.hostelBlock.findMany(),
    ]);

    const baselineWater = readings.filter((r) => r.utilityType === 'WATER_LITERS' && r.sourceType === 'DEMO_BASELINE').reduce((s, r) => s + r.readingValue, 0);
    const currentWater = readings.filter((r) => r.utilityType === 'WATER_LITERS' && r.sourceType === 'VERIFIED_MANUAL').reduce((s, r) => s + r.readingValue, 0);
    const baselineElec = readings.filter((r) => r.utilityType === 'ELECTRICITY_KWH' && r.sourceType === 'DEMO_BASELINE').reduce((s, r) => s + r.readingValue, 0);
    const currentElec = readings.filter((r) => r.utilityType === 'ELECTRICITY_KWH' && r.sourceType === 'VERIFIED_MANUAL').reduce((s, r) => s + r.readingValue, 0);

    const resolvedEcoReports = ecoReports.filter((e) => e.status === 'VERIFIED' || e.status === 'RESOLVED').length;
    const totalParticipants = challenges.reduce((s, c) => s + c.participants.length, 0);

    const scoreBreakdown = calculateSustainabilityScore({
      baselineWater,
      currentWater,
      baselineElectricity: baselineElec,
      currentElectricity: currentElec,
      resolvedEcoReports,
      challengeParticipants: totalParticipants,
    });

    res.json({
      scoreBreakdown,
      readings,
      blocks,
      challenges: challenges.map((c) => ({
        ...c,
        participantCount: c.participants.length,
        joinedByMe: c.participants.some((p) => p.userId === req.user!.id),
      })),
      ecoReports,
      dataIntegrityNote:
        'Readings are explicitly tagged VERIFIED_MANUAL (entered by hostel staff) or DEMO_BASELINE (synthetic reference). StaySphere does not fabricate live IoT sensor streams.',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/readings', authenticate, requireRole('ADMIN'), validateBody(readingSchema), async (req, res, next) => {
  try {
    const unit = req.body.utilityType === 'WATER_LITERS' ? 'Liters' : 'kWh';
    const reading = await prisma.utilityReading.create({
      data: { ...req.body, unit, verifiedById: req.user!.id },
      include: { block: true },
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'UTILITY_READING_RECORDED',
      entityType: 'UtilityReading',
      entityId: reading.id,
      details: { block: reading.block.code, utilityType: reading.utilityType, value: reading.readingValue },
    });
    res.status(201).json({ reading });
  } catch (err) {
    next(err);
  }
});

router.post('/eco-reports', authenticate, validateBody(ecoReportSchema), async (req, res, next) => {
  try {
    const report = await prisma.ecoReport.create({
      data: { ...req.body, userId: req.user!.id },
    });
    res.status(201).json({ report });
  } catch (err) {
    next(err);
  }
});

router.patch('/eco-reports/:id', authenticate, requireRole('ADMIN', 'STAFF'), async (req, res, next) => {
  try {
    const status = z.enum(['OPEN', 'VERIFIED', 'RESOLVED']).parse(req.body.status);
    const report = await prisma.ecoReport.update({
      where: { id: String(req.params.id) },
      data: { status },
    });
    res.json({ report });
  } catch (err) {
    next(err);
  }
});

router.post('/challenges', authenticate, requireRole('ADMIN'), validateBody(challengeSchema), async (req, res, next) => {
  try {
    const challenge = await prisma.sustainabilityChallenge.create({ data: req.body });
    res.status(201).json({ challenge });
  } catch (err) {
    next(err);
  }
});

router.post('/challenges/:id/join', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const participation = await prisma.challengeParticipation.upsert({
      where: { challengeId_userId: { challengeId: String(req.params.id), userId: req.user!.id } },
      update: {},
      create: {
        challengeId: String(req.params.id),
        userId: req.user!.id,
        progressNotes: 'Joined conservation pledge.',
      },
    });
    res.status(201).json({ participation });
  } catch (err) {
    next(err);
  }
});

export default router;
