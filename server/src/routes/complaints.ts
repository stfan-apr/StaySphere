import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { safeImageUpload } from '../middleware/upload.js';
import { computeComplaintStats } from '../paradigms/fp/calculations.js';
import { escalateOverdueComplaintsWorkflow, updateComplaintWorkflow } from '../paradigms/procedural/workflows.js';
import { recordAuditLog } from '../utils/audit.js';
import { sanitizeString } from '../utils/sanitize.js';

const router = Router();

const createComplaintSchema = z.object({
  category: z.enum(['PLUMBING', 'ELECTRICAL', 'WIFI', 'CLEANING', 'FURNITURE', 'WATER_SUPPLY', 'LAUNDRY', 'OTHER']),
  title: z.string().min(4).max(120),
  description: z.string().min(8).max(1000),
  location: z.string().min(2).max(120),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).default('MEDIUM'),
});

router.get('/', authenticate, async (req, res, next) => {
  try {
    const where =
      req.user!.role === 'ADMIN'
        ? {}
        : req.user!.role === 'STAFF'
          ? { OR: [{ assignedStaffId: req.user!.id }, { status: 'OPEN' }] }
          : { userId: req.user!.id };

    const complaints = await prisma.complaint.findMany({
      where,
      include: {
        user: { select: { id: true, fullName: true, studentProfile: { select: { room: { select: { roomNumber: true } } } } } },
        assignedStaff: { select: { id: true, fullName: true, staffProfile: { select: { specialty: true } } } },
        history: {
          include: { changedBy: { select: { fullName: true, role: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const stats = computeComplaintStats(complaints);
    res.json({ complaints, stats });
  } catch (err) {
    next(err);
  }
});

router.post('/', authenticate, safeImageUpload.single('image'), async (req, res, next) => {
  try {
    const parsed = createComplaintSchema.parse({
      category: req.body.category,
      title: sanitizeString(String(req.body.title ?? '')),
      description: sanitizeString(String(req.body.description ?? '')),
      location: sanitizeString(String(req.body.location ?? '')),
      priority: req.body.priority || 'MEDIUM',
    });

    const slaSetting = await prisma.systemSetting.findUnique({ where: { key: 'COMPLAINT_SLA_HOURS' } });
    const slaHours = Number(slaSetting?.value ?? '24') || 24;
    const priorityMultiplier = parsed.priority === 'URGENT' ? 0.25 : parsed.priority === 'HIGH' ? 0.5 : 1;
    const slaDueAt = new Date(Date.now() + slaHours * priorityMultiplier * 3600000);
    const ticketNumber = `HP-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

    const complaint = await prisma.$transaction(async (tx) => {
      const created = await tx.complaint.create({
        data: {
          ticketNumber,
          userId: req.user!.id,
          ...parsed,
          imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
          slaDueAt,
        },
      });
      await tx.complaintStatusHistory.create({
        data: {
          complaintId: created.id,
          fromStatus: null,
          toStatus: 'OPEN',
          changedById: req.user!.id,
          note: 'Complaint ticket submitted.',
        },
      });
      return created;
    });

    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id', authenticate, requireRole('ADMIN', 'STAFF'), async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED']).optional(),
        priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
        assignedStaffId: z.string().nullable().optional(),
        internalNotes: z.string().max(600).optional(),
        note: z.string().max(300).optional(),
      })
      .parse(req.body);

    const updated = await updateComplaintWorkflow({
      complaintId: String(req.params.id),
      actorId: req.user!.id,
      toStatus: body.status,
      priority: body.priority,
      assignedStaffId: body.assignedStaffId,
      internalNotes: body.internalNotes,
      note: body.note,
    });

    if (req.user!.role === 'ADMIN') {
      await recordAuditLog({
        actorId: req.user!.id,
        action: 'COMPLAINT_UPDATED',
        entityType: 'Complaint',
        entityId: updated.id,
        details: body,
      });
    }

    res.json({ complaint: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/rate', authenticate, async (req, res, next) => {
  try {
    const body = z.object({ rating: z.number().int().min(1).max(5), ratingComment: z.string().max(300).optional() }).parse(req.body);
    const existing = await prisma.complaint.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      res.status(404).json({ error: 'Ticket not found.' });
      return;
    }
    if (existing.userId !== req.user!.id) {
      res.status(403).json({ error: 'You can only rate your own complaint.' });
      return;
    }
    if (existing.status !== 'RESOLVED') {
      res.status(400).json({ error: 'Only resolved tickets can be rated.' });
      return;
    }

    const updated = await prisma.complaint.update({
      where: { id: existing.id },
      data: { rating: body.rating, ratingComment: body.ratingComment ?? '' },
    });
    res.json({ complaint: updated });
  } catch (err) {
    next(err);
  }
});

router.post('/escalate-overdue', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const result = await escalateOverdueComplaintsWorkflow(req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
