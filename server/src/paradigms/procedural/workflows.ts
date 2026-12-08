/**
 * PROCEDURAL PROGRAMMING PARADIGM — Sequential Multi-Step Workflows
 *
 * Demonstrates step-by-step imperative control flow with explicit guard checks,
 * atomic database transactions, and deterministic error reporting.
 */

import { prisma } from '../../lib/prisma.js';
import { BookingEntity, ComplaintEntity, FacilityEntity, QueueManager } from '../oop/entities.js';
import { computeQueuePositions, estimateQueueWaitMinutes } from '../fp/calculations.js';
import { domainEvents } from '../events/eventBus.js';

export class DomainError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'DomainError';
  }
}

/** Step-by-step procedural workflow for facility reservation with conflict prevention. */
export async function processBookingWorkflow(input: {
  facilityId: string;
  userId: string;
  date: string;
  startHour: number;
  endHour: number;
  purpose: string;
}) {
  // Step 1: Validate date & hour ordering
  if (input.endHour <= input.startHour) {
    throw new DomainError(400, 'End hour must be after start hour.');
  }

  // Step 2: Execute transactional overlap and capacity validation
  const created = await prisma.$transaction(async (tx) => {
    const facility = await tx.facility.findUnique({ where: { id: input.facilityId } });
    if (!facility) throw new DomainError(404, 'Facility not found.');

    const facilityObj = new FacilityEntity(
      facility.id,
      facility.name,
      facility.status,
      facility.openHour,
      facility.closeHour,
      facility.capacity,
    );

    if (!facilityObj.isOperational()) {
      throw new DomainError(409, `${facility.name} is currently unavailable (${facility.status}).`);
    }
    if (!facilityObj.isWithinOperatingHours(input.startHour, input.endHour)) {
      throw new DomainError(400, `Operating hours are ${facility.openHour}:00 to ${facility.closeHour}:00.`);
    }

    const existingSameDay = await tx.booking.findMany({
      where: {
        facilityId: input.facilityId,
        date: input.date,
        status: { in: ['CONFIRMED', 'PENDING'] },
      },
    });

    // Prevent student from booking duplicate overlapping slots
    const userDuplicate = existingSameDay.some(
      (b) => b.userId === input.userId && new BookingEntity(b.facilityId, b.userId, b.date, b.startHour, b.endHour, b.status).overlaps(input.startHour, input.endHour),
    );
    if (userDuplicate) {
      throw new DomainError(409, 'You already have a reservation overlapping this time slot.');
    }

    // Check overlapping facility capacity (single-booking exclusive for rooms/courts, or up to capacity for gym)
    const overlappingCount = existingSameDay.filter((b) =>
      new BookingEntity(b.facilityId, b.userId, b.date, b.startHour, b.endHour, b.status).overlaps(
        input.startHour,
        input.endHour,
      ),
    ).length;

    const maxConcurrent = facility.category === 'GYM' ? facility.capacity : 1;
    if (overlappingCount >= maxConcurrent) {
      throw new DomainError(409, 'This time slot conflicts with an existing reservation.');
    }

    const status = facility.requiresApproval ? 'PENDING' : 'CONFIRMED';

    const booking = await tx.booking.create({
      data: {
        facilityId: input.facilityId,
        userId: input.userId,
        date: input.date,
        startHour: input.startHour,
        endHour: input.endHour,
        purpose: input.purpose,
        status,
      },
      include: { facility: true },
    });

    return booking;
  });

  // Step 3: Emit event-driven notification
  domainEvents.publish('BOOKING_CREATED', {
    userId: input.userId,
    facilityName: created.facility.name,
    date: created.date,
    startHour: created.startHour,
    endHour: created.endHour,
    status: created.status,
  });

  return created;
}

/** Step-by-step procedural workflow for FIFO FairQueue joining. */
export async function joinLaundryQueueWorkflow(input: {
  machineId: string;
  userId: string;
  notes?: string;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const machine = await tx.washingMachine.findUnique({ where: { id: input.machineId } });
    if (!machine) throw new DomainError(404, 'Washing machine not found.');
    if (machine.status === 'MAINTENANCE' || machine.status === 'OUT_OF_ORDER') {
      throw new DomainError(409, `${machine.name} is currently under ${machine.status.toLowerCase()}.`);
    }

    const activeEntries = await tx.queueEntry.findMany({
      where: { machineId: input.machineId, status: { in: ['ACTIVE', 'WAITING'] } },
      orderBy: { position: 'asc' },
    });

    const manager = new QueueManager(activeEntries);
    if (manager.hasActiveEntry(input.userId)) {
      throw new DomainError(409, 'You already have an active or waiting entry for this machine.');
    }

    const shouldStartImmediately = activeEntries.length === 0 && machine.status === 'AVAILABLE';
    const nextPos = manager.nextPosition();
    const status = shouldStartImmediately ? 'ACTIVE' : 'WAITING';

    const entry = await tx.queueEntry.create({
      data: {
        machineId: input.machineId,
        userId: input.userId,
        status,
        position: nextPos,
        startedAt: shouldStartImmediately ? new Date() : null,
        notes: input.notes ?? '',
      },
    });

    if (shouldStartImmediately) {
      await tx.washingMachine.update({
        where: { id: input.machineId },
        data: { status: 'IN_USE' },
      });
    }

    await tx.queueHistory.create({
      data: {
        machineId: input.machineId,
        userId: input.userId,
        action: shouldStartImmediately ? 'STARTED' : 'JOINED',
        waitMinutes: 0,
      },
    });

    const waitMinutes = shouldStartImmediately
      ? 0
      : estimateQueueWaitMinutes(activeEntries.length, machine.cycleMinutes, Math.ceil(machine.cycleMinutes * 0.6));

    return { entry, machine, position: nextPos, estimatedWaitMinutes: waitMinutes };
  });

  domainEvents.publish('QUEUE_JOINED', {
    userId: input.userId,
    machineName: result.machine.name,
    position: result.position,
    estimatedWaitMinutes: result.estimatedWaitMinutes,
  });

  return result.entry;
}

/** Step-by-step procedural workflow to cancel or advance a laundry queue entry and promote the next FIFO resident. */
export async function advanceOrCancelQueueWorkflow(input: {
  entryId: string;
  actorId: string;
  actorRole: string;
  outcome: 'COMPLETED' | 'CANCELLED' | 'NO_SHOW' | 'REMOVED_BY_ADMIN';
}) {
  const promotedInfo = await prisma.$transaction(async (tx) => {
    const entry = await tx.queueEntry.findUnique({
      where: { id: input.entryId },
      include: { machine: true },
    });
    if (!entry) throw new DomainError(404, 'Queue entry not found.');
    if (entry.status !== 'ACTIVE' && entry.status !== 'WAITING') {
      throw new DomainError(400, 'Queue entry is no longer active.');
    }
    if (input.actorRole !== 'ADMIN' && entry.userId !== input.actorId) {
      throw new DomainError(403, 'You can only cancel your own queue entry.');
    }

    const finalEntryStatus = input.outcome === 'REMOVED_BY_ADMIN' ? 'CANCELLED' : input.outcome;
    await tx.queueEntry.update({
      where: { id: entry.id },
      data: { status: finalEntryStatus, completedAt: new Date() },
    });

    const waitMin = Math.max(0, Math.round((Date.now() - entry.joinedAt.getTime()) / 60000));
    await tx.queueHistory.create({
      data: {
        machineId: entry.machineId,
        userId: entry.userId,
        action: input.outcome,
        waitMinutes: waitMin,
      },
    });

    // Re-index remaining entries deterministically
    const remaining = await tx.queueEntry.findMany({
      where: { machineId: entry.machineId, status: { in: ['ACTIVE', 'WAITING'] } },
      orderBy: [{ joinedAt: 'asc' }],
    });

    let promotedUserId: string | null = null;
    const hasActive = remaining.some((r) => r.status === 'ACTIVE');

    if (!hasActive && remaining.length > 0 && entry.machine.status !== 'MAINTENANCE' && entry.machine.status !== 'OUT_OF_ORDER') {
      const nextUp = remaining[0];
      await tx.queueEntry.update({
        where: { id: nextUp.id },
        data: { status: 'ACTIVE', position: 1, startedAt: new Date() },
      });
      await tx.washingMachine.update({
        where: { id: entry.machineId },
        data: { status: 'IN_USE' },
      });
      await tx.queueHistory.create({
        data: {
          machineId: entry.machineId,
          userId: nextUp.userId,
          action: 'STARTED',
          waitMinutes: Math.max(0, Math.round((Date.now() - nextUp.joinedAt.getTime()) / 60000)),
        },
      });
      promotedUserId = nextUp.userId;

      for (let i = 1; i < remaining.length; i++) {
        await tx.queueEntry.update({
          where: { id: remaining[i].id },
          data: { position: i + 1 },
        });
      }
    } else {
      const positioned = computeQueuePositions(remaining, entry.machine.cycleMinutes);
      for (const p of positioned) {
        await tx.queueEntry.update({
          where: { id: p.item.id },
          data: { position: p.position },
        });
      }
      if (remaining.length === 0 && entry.machine.status === 'IN_USE') {
        await tx.washingMachine.update({
          where: { id: entry.machineId },
          data: { status: 'AVAILABLE' },
        });
      }
    }

    return { promotedUserId, machineName: entry.machine.name };
  });

  if (promotedInfo.promotedUserId) {
    domainEvents.publish('QUEUE_PROMOTED', {
      userId: promotedInfo.promotedUserId,
      machineName: promotedInfo.machineName,
    });
  }
}

/** Step-by-step procedural workflow for updating complaint status & history. */
export async function updateComplaintWorkflow(input: {
  complaintId: string;
  actorId: string;
  toStatus?: string;
  priority?: string;
  assignedStaffId?: string | null;
  internalNotes?: string;
  note?: string;
}) {
  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.complaint.findUnique({ where: { id: input.complaintId } });
    if (!existing) throw new DomainError(404, 'Complaint ticket not found.');

    const entity = new ComplaintEntity(existing.id, existing.status, existing.slaDueAt);
    const nextStatus = input.toStatus ?? existing.status;

    if (!entity.canTransitionTo(nextStatus)) {
      throw new DomainError(400, `Invalid status transition from ${existing.status} to ${nextStatus}.`);
    }

    const complaint = await tx.complaint.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        priority: input.priority ?? existing.priority,
        assignedStaffId: input.assignedStaffId !== undefined ? input.assignedStaffId : existing.assignedStaffId,
        internalNotes: input.internalNotes !== undefined ? input.internalNotes : existing.internalNotes,
        escalated: nextStatus === 'ESCALATED' ? true : existing.escalated,
        resolvedAt: nextStatus === 'RESOLVED' ? new Date() : existing.resolvedAt,
      },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        assignedStaff: { select: { id: true, fullName: true } },
        history: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (nextStatus !== existing.status || input.note) {
      await tx.complaintStatusHistory.create({
        data: {
          complaintId: existing.id,
          fromStatus: existing.status,
          toStatus: nextStatus,
          changedById: input.actorId,
          note: input.note ?? `Updated to ${nextStatus}`,
        },
      });
    }

    return { complaint, previousStatus: existing.status };
  });

  if (updated.complaint.status !== updated.previousStatus) {
    domainEvents.publish('COMPLAINT_UPDATED', {
      complaintId: updated.complaint.id,
      ticketNumber: updated.complaint.ticketNumber,
      userId: updated.complaint.userId,
      toStatus: updated.complaint.status,
      changedById: input.actorId,
    });
  }

  return updated.complaint;
}

/** Procedural SLA escalation sweep for overdue unresolved complaints. */
export async function escalateOverdueComplaintsWorkflow(actorId: string) {
  const now = new Date();
  const candidates = await prisma.complaint.findMany({
    where: {
      status: { in: ['OPEN', 'ASSIGNED', 'IN_PROGRESS'] },
      escalated: false,
      slaDueAt: { lt: now },
    },
  });

  const escalatedIds: string[] = [];
  for (const c of candidates) {
    await prisma.$transaction(async (tx) => {
      await tx.complaint.update({
        where: { id: c.id },
        data: { status: 'ESCALATED', escalated: true, priority: 'URGENT' },
      });
      await tx.complaintStatusHistory.create({
        data: {
          complaintId: c.id,
          fromStatus: c.status,
          toStatus: 'ESCALATED',
          changedById: actorId,
          note: 'Automatically escalated after exceeding SLA deadline.',
        },
      });
    });
    escalatedIds.push(c.id);
    domainEvents.publish('COMPLAINT_ESCALATED', {
      complaintId: c.id,
      ticketNumber: c.ticketNumber,
      userId: c.userId,
      actorId,
    });
  }

  return { escalatedCount: escalatedIds.length, escalatedIds };
}

/** Procedural workflow to register a student parcel and log history + notification + audit. */
export async function registerParcelWorkflow(input: {
  trackingCode: string;
  userId: string;
  courier: string;
  description: string;
  shelfLocation: string;
  actorId: string;
  notes?: string;
}) {
  const parcel = await prisma.$transaction(async (tx) => {
    const resident = await tx.user.findUnique({ where: { id: input.userId } });
    if (!resident || resident.role !== 'STUDENT') {
      throw new DomainError(400, 'Target recipient must be an active student resident.');
    }

    const created = await tx.parcel.create({
      data: {
        trackingCode: input.trackingCode,
        userId: input.userId,
        courier: input.courier,
        description: input.description,
        shelfLocation: input.shelfLocation,
        status: 'READY_FOR_PICKUP',
        receivedById: input.actorId,
        notes: input.notes ?? '',
      },
      include: { user: { select: { id: true, fullName: true, email: true } } },
    });

    await tx.parcelHistory.create({
      data: {
        parcelId: created.id,
        status: 'READY_FOR_PICKUP',
        actorId: input.actorId,
        note: `Logged by hostel desk on ${input.shelfLocation}.`,
      },
    });

    return created;
  });

  domainEvents.publish('PARCEL_REGISTERED', {
    parcelId: parcel.id,
    trackingCode: parcel.trackingCode,
    userId: parcel.userId,
    shelfLocation: parcel.shelfLocation,
    actorId: input.actorId,
  });

  return parcel;
}
