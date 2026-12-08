import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { computeQueuePositions, calculateSustainabilityScore } from '../paradigms/fp/calculations.js';

const router = Router();

const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

router.get('/student', authenticate, requireRole('STUDENT'), async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const todayIso = new Date().toISOString().slice(0, 10);
    const todayDay = WEEKDAYS[new Date().getDay()];

    const [
      activeQueues,
      upcomingBookings,
      openComplaints,
      pendingParcels,
      todaysMess,
      notices,
      upcomingEvents,
      challenges,
      ecoReportsCount,
      unreadNotifications,
      reminders,
      utilityReadings,
      challengeParticipants,
    ] = await Promise.all([
      prisma.queueEntry.findMany({
        where: { userId, status: { in: ['ACTIVE', 'WAITING'] } },
        include: { machine: { include: { queueEntries: { where: { status: { in: ['ACTIVE', 'WAITING'] } } } } } },
      }),
      prisma.booking.findMany({
        where: { userId, date: { gte: todayIso }, status: { in: ['CONFIRMED', 'PENDING'] } },
        include: { facility: true },
        orderBy: [{ date: 'asc' }, { startHour: 'asc' }],
        take: 4,
      }),
      prisma.complaint.findMany({
        where: { userId, status: { not: 'RESOLVED' } },
        orderBy: { createdAt: 'desc' },
        take: 4,
      }),
      prisma.parcel.findMany({
        where: { userId, status: { not: 'COLLECTED' } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.messMenu.findMany({ where: { dayOfWeek: todayDay } }),
      prisma.notice.findMany({
        orderBy: [{ isEmergency: 'desc' }, { publishAt: 'desc' }],
        take: 4,
        include: { acks: { where: { userId } } },
      }),
      prisma.event.findMany({
        where: { startTime: { gte: new Date() }, status: 'UPCOMING' },
        include: { registrations: true },
        orderBy: { startTime: 'asc' },
        take: 3,
      }),
      prisma.challengeParticipation.count({ where: { userId } }),
      prisma.ecoReport.count({ where: { status: { in: ['VERIFIED', 'RESOLVED'] } } }),
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      prisma.reminder.findMany({
        where: { userId, isCompleted: false },
        orderBy: { dueAt: 'asc' },
        take: 5,
      }),
      prisma.utilityReading.findMany(),
      prisma.challengeParticipation.count(),
    ]);

    const laundrySummary = activeQueues.map((q) => {
      const positioned = computeQueuePositions(q.machine.queueEntries, q.machine.cycleMinutes);
      const mine = positioned.find((p) => p.item.id === q.id);
      return {
        entryId: q.id,
        machineId: q.machineId,
        machineName: q.machine.name,
        status: q.status,
        position: mine?.position ?? q.position,
        estimatedWaitMinutes: mine?.estimatedWaitMinutes ?? 0,
      };
    });

    const baselineWater = utilityReadings.filter((u) => u.utilityType === 'WATER_LITERS' && u.sourceType === 'DEMO_BASELINE').reduce((s, r) => s + r.readingValue, 0);
    const currentWater = utilityReadings.filter((u) => u.utilityType === 'WATER_LITERS' && u.sourceType === 'VERIFIED_MANUAL').reduce((s, r) => s + r.readingValue, 0);
    const baselineElec = utilityReadings.filter((u) => u.utilityType === 'ELECTRICITY_KWH' && u.sourceType === 'DEMO_BASELINE').reduce((s, r) => s + r.readingValue, 0);
    const currentElec = utilityReadings.filter((u) => u.utilityType === 'ELECTRICITY_KWH' && u.sourceType === 'VERIFIED_MANUAL').reduce((s, r) => s + r.readingValue, 0);

    const sustainability = calculateSustainabilityScore({
      baselineWater,
      currentWater,
      baselineElectricity: baselineElec,
      currentElectricity: currentElec,
      resolvedEcoReports: ecoReportsCount,
      challengeParticipants,
    });

    res.json({
      todayDay,
      todayIso,
      laundrySummary,
      upcomingBookings,
      openComplaints,
      pendingParcels,
      todaysMess: todaysMess.map((m) => ({ ...m, items: JSON.parse(m.itemsJson) })),
      notices,
      upcomingEvents,
      sustainability: { ...sustainability, myChallengesCount: challenges },
      notifications: unreadNotifications,
      reminders,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/admin', authenticate, requireRole('ADMIN'), async (_req, res, next) => {
  try {
    const [
      residentCount,
      activeQueueCount,
      pendingBookingsCount,
      openComplaintsCount,
      overdueComplaintsCount,
      uncollectedParcelsCount,
      openEcoReportsCount,
      recentComplaints,
      recentAudits,
      machines,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT', isActive: true } }),
      prisma.queueEntry.count({ where: { status: { in: ['ACTIVE', 'WAITING'] } } }),
      prisma.booking.count({ where: { status: 'PENDING' } }),
      prisma.complaint.count({ where: { status: { not: 'RESOLVED' } } }),
      prisma.complaint.count({ where: { status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] }, slaDueAt: { lt: new Date() } } }),
      prisma.parcel.count({ where: { status: { not: 'COLLECTED' } } }),
      prisma.ecoReport.count({ where: { status: 'OPEN' } }),
      prisma.complaint.findMany({
        where: { status: { not: 'RESOLVED' } },
        include: { user: { select: { fullName: true } }, assignedStaff: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      prisma.auditLog.findMany({
        include: { actor: { select: { fullName: true, role: true } } },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.washingMachine.findMany({ include: { block: true } }),
    ]);

    res.json({
      kpis: {
        residentCount,
        activeQueueCount,
        pendingBookingsCount,
        openComplaintsCount,
        overdueComplaintsCount,
        uncollectedParcelsCount,
        openEcoReportsCount,
      },
      recentComplaints,
      recentAudits,
      machines,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/staff', authenticate, requireRole('STAFF', 'ADMIN'), async (req, res, next) => {
  try {
    const [assignedComplaints, readyParcels] = await Promise.all([
      prisma.complaint.findMany({
        where: req.user!.role === 'STAFF' ? { assignedStaffId: req.user!.id } : { status: { not: 'RESOLVED' } },
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.parcel.findMany({
        where: { status: { not: 'COLLECTED' } },
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);
    res.json({ assignedComplaints, readyParcels });
  } catch (err) {
    next(err);
  }
});

export default router;
