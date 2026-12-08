import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';
import { calculateFacilityUtilization } from '../paradigms/fp/calculations.js';
import { FacilityEntity } from '../paradigms/oop/entities.js';
import { processBookingWorkflow } from '../paradigms/procedural/workflows.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const createBookingSchema = z.object({
  facilityId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.'),
  startHour: z.number().int().min(0).max(23),
  endHour: z.number().int().min(1).max(24),
  purpose: z.string().min(3).max(200),
});

const facilitySchema = z.object({
  name: z.string().min(2).max(80),
  category: z.string().min(2).max(40),
  location: z.string().min(2).max(100),
  description: z.string().min(5).max(400),
  capacity: z.number().int().min(1).max(200),
  openHour: z.number().int().min(0).max(23).default(6),
  closeHour: z.number().int().min(1).max(24).default(22),
  requiresApproval: z.boolean().default(false),
  status: z.enum(['AVAILABLE', 'MAINTENANCE', 'CLOSED']).default('AVAILABLE'),
});

router.get('/', authenticate, async (_req, res, next) => {
  try {
    const facilities = await prisma.facility.findMany({
      include: {
        bookings: {
          where: { status: { in: ['CONFIRMED', 'COMPLETED', 'PENDING'] } },
        },
      },
      orderBy: { name: 'asc' },
    });

    const result = facilities.map((f) => {
      const entity = new FacilityEntity(f.id, f.name, f.status, f.openHour, f.closeHour, f.capacity);
      const utilizationPct = calculateFacilityUtilization(f.bookings, f.openHour, f.closeHour, 7);
      return {
        id: f.id,
        name: f.name,
        category: f.category,
        location: f.location,
        description: f.description,
        capacity: f.capacity,
        openHour: f.openHour,
        closeHour: f.closeHour,
        requiresApproval: f.requiresApproval,
        status: f.status,
        availabilitySummary: entity.describeAvailability(),
        utilizationPct,
        totalBookings: f.bookings.length,
      };
    });

    res.json({ facilities: result });
  } catch (err) {
    next(err);
  }
});

router.get('/:id/slots', authenticate, async (req, res, next) => {
  try {
    const date = typeof req.query.date === 'string' ? req.query.date : new Date().toISOString().slice(0, 10);
    const facility = await prisma.facility.findUnique({ where: { id: String(req.params.id) } });
    if (!facility) {
      res.status(404).json({ error: 'Facility not found.' });
      return;
    }

    const bookings = await prisma.booking.findMany({
      where: { facilityId: facility.id, date, status: { in: ['CONFIRMED', 'PENDING'] } },
      select: { id: true, startHour: true, endHour: true, status: true, userId: true },
    });

    const slots = [];
    for (let h = facility.openHour; h < facility.closeHour; h++) {
      const activeForHour = bookings.filter((b) => h >= b.startHour && h < b.endHour);
      const maxConcurrent = facility.category === 'GYM' ? facility.capacity : 1;
      slots.push({
        hour: h,
        label: `${String(h).padStart(2, '0')}:00 - ${String(h + 1).padStart(2, '0')}:00`,
        available: facility.status === 'AVAILABLE' && activeForHour.length < maxConcurrent,
        bookedCount: activeForHour.length,
        capacityLimit: maxConcurrent,
        mine: activeForHour.some((b) => b.userId === req.user!.id),
      });
    }

    res.json({ facility, date, slots });
  } catch (err) {
    next(err);
  }
});

router.get('/bookings/list', authenticate, async (req, res, next) => {
  try {
    const bookings = await prisma.booking.findMany({
      where: req.user!.role === 'ADMIN' ? {} : { userId: req.user!.id },
      include: {
        facility: true,
        user: { select: { id: true, fullName: true, email: true } },
      },
      orderBy: [{ date: 'desc' }, { startHour: 'asc' }],
    });
    res.json({ bookings });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings', authenticate, validateBody(createBookingSchema), async (req, res, next) => {
  try {
    const booking = await processBookingWorkflow({
      ...req.body,
      userId: req.user!.id,
    });
    res.status(201).json({ booking });
  } catch (err) {
    next(err);
  }
});

router.post('/bookings/:id/cancel', authenticate, async (req, res, next) => {
  try {
    const booking = await prisma.booking.findUnique({ where: { id: String(req.params.id) } });
    if (!booking) {
      res.status(404).json({ error: 'Booking not found.' });
      return;
    }
    if (req.user!.role !== 'ADMIN' && booking.userId !== req.user!.id) {
      res.status(403).json({ error: 'Cannot cancel another resident booking.' });
      return;
    }
    const updated = await prisma.booking.update({
      where: { id: booking.id },
      data: { status: 'CANCELLED' },
    });
    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.patch('/bookings/:id/status', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const status = z.enum(['CONFIRMED', 'CANCELLED', 'COMPLETED']).parse(req.body.status);
    const updated = await prisma.booking.update({
      where: { id: String(req.params.id) },
      data: { status, approvedById: req.user!.id },
      include: { facility: true },
    });
    await prisma.notification.create({
      data: {
        userId: updated.userId,
        title: `Booking ${status}`,
        message: `Your reservation for ${updated.facility.name} on ${updated.date} is now ${status}.`,
        category: 'BOOKING',
        link: '/student/facilities',
      },
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: `BOOKING_${status}`,
      entityType: 'Booking',
      entityId: updated.id,
    });
    res.json({ booking: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, requireRole('ADMIN'), validateBody(facilitySchema), async (req, res, next) => {
  try {
    const facility = await prisma.facility.create({ data: req.body });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'FACILITY_CREATED',
      entityType: 'Facility',
      entityId: facility.id,
      details: { name: facility.name },
    });
    res.status(201).json({ facility });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, requireRole('ADMIN'), validateBody(facilitySchema.partial()), async (req, res, next) => {
  try {
    const facility = await prisma.facility.update({
      where: { id: String(req.params.id) },
      data: req.body,
    });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'FACILITY_UPDATED',
      entityType: 'Facility',
      entityId: facility.id,
      details: req.body,
    });
    res.json({ facility });
  } catch (err) {
    next(err);
  }
});

export default router;
