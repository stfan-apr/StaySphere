import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { computeComplaintStats, calculateFacilityUtilization } from '../paradigms/fp/calculations.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

router.use(authenticate, requireRole('ADMIN'));

router.get('/students', async (_req, res, next) => {
  try {
    const students = await prisma.user.findMany({
      where: { role: 'STUDENT' },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        createdAt: true,
        studentProfile: {
          include: {
            room: {
              include: {
                floor: { include: { block: true } },
              },
            },
          },
        },
      },
      orderBy: { fullName: 'asc' },
    });
    res.json({ students });
  } catch (err) {
    next(err);
  }
});

router.patch('/students/:id/room', async (req, res, next) => {
  try {
    const roomId = z.string().nullable().parse(req.body.roomId);
    const updated = await prisma.studentProfile.update({
      where: { userId: String(req.params.id) },
      data: { roomId },
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'STUDENT_ROOM_ASSIGNED',
      entityType: 'StudentProfile',
      entityId: updated.id,
      details: { roomId },
    });
    res.json({ studentProfile: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/blocks', async (_req, res, next) => {
  try {
    const blocks = await prisma.hostelBlock.findMany({
      include: {
        floors: {
          orderBy: { floorNumber: 'asc' },
          include: {
            rooms: {
              orderBy: { roomNumber: 'asc' },
              include: {
                residents: {
                  include: { user: { select: { id: true, fullName: true } } },
                },
              },
            },
          },
        },
      },
      orderBy: { code: 'asc' },
    });
    res.json({ blocks });
  } catch (err) {
    next(err);
  }
});

router.post('/blocks', async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().min(2).max(80),
        code: z.string().min(2).max(20),
        wing: z.string().min(2).max(60),
        totalFloors: z.number().int().min(1).max(20),
        wardenName: z.string().min(2).max(80),
      })
      .parse(req.body);
    const block = await prisma.hostelBlock.create({ data: body });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'BLOCK_CREATED',
      entityType: 'HostelBlock',
      entityId: block.id,
      details: { code: block.code },
    });
    res.status(201).json({ block });
  } catch (err) {
    next(err);
  }
});

router.get('/staff', async (_req, res, next) => {
  try {
    const staff = await prisma.user.findMany({
      where: { role: 'STAFF' },
      select: {
        id: true,
        email: true,
        fullName: true,
        isActive: true,
        staffProfile: true,
        assignedComplaints: {
          select: { id: true, status: true, ticketNumber: true },
        },
      },
    });
    res.json({ staff });
  } catch (err) {
    next(err);
  }
});

router.get('/analytics', async (req, res, next) => {
  try {
    const blockFilter = typeof req.query.blockId === 'string' && req.query.blockId !== 'ALL' ? req.query.blockId : undefined;
    const [
      residentsTotal,
      activeQueues,
      queueHistory,
      machines,
      facilities,
      complaints,
      mealAttendances,
      parcels,
      marketplaceCount,
      utilityReadings,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'STUDENT', isActive: true } }),
      prisma.queueEntry.count({ where: { status: { in: ['ACTIVE', 'WAITING'] } } }),
      prisma.queueHistory.findMany({ include: { machine: true } }),
      prisma.washingMachine.findMany({ where: blockFilter ? { blockId: blockFilter } : {}, include: { block: true, queueHistory: true } }),
      prisma.facility.findMany({ include: { bookings: true } }),
      prisma.complaint.findMany(),
      prisma.mealAttendance.findMany({ where: { attending: true } }),
      prisma.parcel.findMany(),
      prisma.marketplaceListing.count({ where: { status: 'ACTIVE' } }),
      prisma.utilityReading.findMany({ where: blockFilter ? { blockId: blockFilter } : {}, include: { block: true }, orderBy: { periodLabel: 'asc' } }),
    ]);

    const complaintStats = computeComplaintStats(complaints);

    // Peak laundry hours computed strictly from real QueueHistory timestamps
    const hourBuckets: Record<string, number> = {};
    for (let h = 6; h <= 22; h += 2) {
      hourBuckets[`${String(h).padStart(2, '0')}:00`] = 0;
    }
    for (const q of queueHistory) {
      const hr = new Date(q.createdAt).getHours();
      const bucketHr = Math.min(22, Math.max(6, Math.floor(hr / 2) * 2));
      const key = `${String(bucketHr).padStart(2, '0')}:00`;
      hourBuckets[key] = (hourBuckets[key] ?? 0) + 1;
    }

    const facilityUtilization = facilities.map((f) => ({
      name: f.name,
      utilizationPct: calculateFacilityUtilization(f.bookings, f.openHour, f.closeHour, 7),
      totalBookings: f.bookings.length,
    }));

    const machineUtilization = machines.map((m) => ({
      name: m.name,
      blockCode: m.block.code,
      cyclesLogged: m.queueHistory.length,
      status: m.status,
    }));

    const parcelStats = ['ARRIVED', 'NOTIFIED', 'READY_FOR_PICKUP', 'COLLECTED'].map((s) => ({
      status: s,
      count: parcels.filter((p) => p.status === s).length,
    }));

    const recurringComplaints = Object.entries(complaintStats.byCategory).map(([category, count]) => ({
      category,
      count,
    }));

    const mealStats = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'].map((mealType) => ({
      mealType,
      totalConfirmed: mealAttendances.filter((a) => a.mealType === mealType).length,
    }));

    res.json({
      dataSourceNotice: 'All counts below reflect live database records. Utility baselines are explicitly tagged DEMO_BASELINE.',
      summary: {
        residentsTotal,
        activeQueues,
        totalComplaints: complaintStats.total,
        avgResolutionHours: complaintStats.avgResolutionHours,
        marketplaceActive: marketplaceCount,
        totalParcels: parcels.length,
      },
      peakLaundryHours: Object.entries(hourBuckets).map(([hour, events]) => ({ hour, events })),
      machineUtilization,
      facilityUtilization,
      recurringComplaints,
      mealStats,
      parcelStats,
      utilityReadings,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/export/:type', async (req, res, next) => {
  try {
    const type = String(req.params.type);
    let rows: Record<string, unknown>[] = [];

    if (type === 'complaints') {
      const data = await prisma.complaint.findMany({ orderBy: { createdAt: 'desc' } });
      rows = data.map((c) => ({
        ticketNumber: c.ticketNumber,
        category: c.category,
        priority: c.priority,
        status: c.status,
        location: c.location,
        escalated: c.escalated,
        createdAt: c.createdAt.toISOString(),
      }));
    } else if (type === 'bookings') {
      const data = await prisma.booking.findMany({ include: { facility: true, user: true } });
      rows = data.map((b) => ({
        facility: b.facility.name,
        resident: b.user.fullName,
        date: b.date,
        startHour: b.startHour,
        endHour: b.endHour,
        status: b.status,
      }));
    } else if (type === 'utilities') {
      const data = await prisma.utilityReading.findMany({ include: { block: true } });
      rows = data.map((u) => ({
        block: u.block.code,
        utilityType: u.utilityType,
        readingValue: u.readingValue,
        unit: u.unit,
        periodLabel: u.periodLabel,
        sourceType: u.sourceType,
      }));
    } else if (type === 'parcels') {
      const data = await prisma.parcel.findMany({ include: { user: true } });
      rows = data.map((p) => ({
        trackingCode: p.trackingCode,
        resident: p.user.fullName,
        courier: p.courier,
        shelfLocation: p.shelfLocation,
        status: p.status,
      }));
    } else {
      const data = await prisma.user.findMany({ where: { role: 'STUDENT' }, include: { studentProfile: true } });
      rows = data.map((s) => ({
        fullName: s.fullName,
        email: s.email,
        studentCode: s.studentProfile?.studentCode ?? '',
        department: s.studentProfile?.department ?? '',
      }));
    }

    const headers = rows.length > 0 ? Object.keys(rows[0]) : ['empty'];
    const csvLines = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
    ];

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'CSV_EXPORT',
      entityType: 'Report',
      entityId: type,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="staysphere-${type}.csv"`);
    res.send(csvLines.join('\n'));
  } catch (err) {
    next(err);
  }
});

router.get('/audit-logs', async (_req, res, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { actor: { select: { fullName: true, email: true, role: true } } },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ logs });
  } catch (err) {
    next(err);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    const settings = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

router.put('/settings/:key', async (req, res, next) => {
  try {
    const value = z.string().min(1).max(120).parse(req.body.value);
    const updated = await prisma.systemSetting.update({
      where: { key: String(req.params.key) },
      data: { value },
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'SYSTEM_SETTING_UPDATED',
      entityType: 'SystemSetting',
      entityId: updated.key,
      details: { value },
    });
    res.json({ setting: updated });
  } catch (err) {
    next(err);
  }
});

export default router;
