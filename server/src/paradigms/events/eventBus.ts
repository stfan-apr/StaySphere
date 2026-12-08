/**
 * EVENT-DRIVEN PROGRAMMING PARADIGM — Typed Domain Event Bus
 *
 * Decouples primary domain workflows from reactive side-effects:
 * - Creating notifications for affected students/staff
 * - Recording immutable administrative audit trails
 */

import { EventEmitter } from 'node:events';
import { prisma } from '../../lib/prisma.js';
import { NotificationEntity } from '../oop/entities.js';

export type DomainEventMap = {
  BOOKING_CREATED: { userId: string; facilityName: string; date: string; startHour: number; endHour: number; status: string };
  QUEUE_JOINED: { userId: string; machineName: string; position: number; estimatedWaitMinutes: number };
  QUEUE_PROMOTED: { userId: string; machineName: string };
  COMPLAINT_UPDATED: { complaintId: string; ticketNumber: string; userId: string; toStatus: string; changedById: string };
  COMPLAINT_ESCALATED: { complaintId: string; ticketNumber: string; userId: string; actorId: string };
  PARCEL_REGISTERED: { parcelId: string; trackingCode: string; userId: string; shelfLocation: string; actorId: string };
  EMERGENCY_PUBLISHED: { noticeId: string; title: string; actorId: string };
};

class StaySphereEventBus extends EventEmitter {
  public publish<K extends keyof DomainEventMap>(event: K, payload: DomainEventMap[K]): void {
    this.emit(event, payload);
  }

  public subscribe<K extends keyof DomainEventMap>(event: K, handler: (payload: DomainEventMap[K]) => Promise<void> | void): void {
    this.on(event, (payload: DomainEventMap[K]) => {
      Promise.resolve(handler(payload)).catch((err) => {
        console.error(`[EventBus] Listener failed for ${event}:`, err);
      });
    });
  }
}

export const domainEvents = new StaySphereEventBus();

let registered = false;

export function registerDomainEventListeners(): void {
  if (registered) return;
  registered = true;

  domainEvents.subscribe('BOOKING_CREATED', async (p) => {
    const note = new NotificationEntity(
      p.userId,
      p.status === 'PENDING' ? 'Booking Request Submitted' : 'Facility Booking Confirmed',
      `${p.facilityName} reserved for ${p.date} (${p.startHour}:00–${p.endHour}:00).`,
      'BOOKING',
      '/student/facilities',
    );
    await prisma.notification.create({ data: note.toRecord() });
  });

  domainEvents.subscribe('QUEUE_JOINED', async (p) => {
    const note = new NotificationEntity(
      p.userId,
      `Laundry Queue Position #${p.position}`,
      `Joined ${p.machineName}. Estimated wait: ~${p.estimatedWaitMinutes} min.`,
      'LAUNDRY',
      '/student/laundry',
    );
    await prisma.notification.create({ data: note.toRecord() });
  });

  domainEvents.subscribe('QUEUE_PROMOTED', async (p) => {
    const note = new NotificationEntity(
      p.userId,
      `Your Turn on ${p.machineName}`,
      `You are now active on ${p.machineName}. Please start your wash within the grace window.`,
      'LAUNDRY',
      '/student/laundry',
    );
    await prisma.notification.create({ data: note.toRecord() });
  });

  domainEvents.subscribe('COMPLAINT_UPDATED', async (p) => {
    const note = new NotificationEntity(
      p.userId,
      `Ticket ${p.ticketNumber} Updated`,
      `Status changed to ${p.toStatus.replace(/_/g, ' ')}.`,
      'COMPLAINT',
      '/student/complaints',
    );
    await prisma.notification.create({ data: note.toRecord() });
  });

  domainEvents.subscribe('COMPLAINT_ESCALATED', async (p) => {
    await prisma.notification.create({
      data: {
        userId: p.userId,
        title: `Ticket ${p.ticketNumber} Escalated`,
        message: 'Your ticket exceeded its SLA window and was escalated to hostel administration.',
        category: 'COMPLAINT',
        link: '/student/complaints',
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: p.actorId,
        action: 'COMPLAINT_SLA_ESCALATED',
        entityType: 'Complaint',
        entityId: p.complaintId,
        detailsJson: JSON.stringify({ ticketNumber: p.ticketNumber }),
      },
    });
  });

  domainEvents.subscribe('PARCEL_REGISTERED', async (p) => {
    await prisma.notification.create({
      data: {
        userId: p.userId,
        title: `New Parcel Arrived (${p.trackingCode})`,
        message: `Ready at ${p.shelfLocation}. Confirm collection once picked up.`,
        category: 'PARCEL',
        link: '/student/parcels',
      },
    });
    await prisma.auditLog.create({
      data: {
        actorId: p.actorId,
        action: 'PARCEL_REGISTERED',
        entityType: 'Parcel',
        entityId: p.parcelId,
        detailsJson: JSON.stringify({ trackingCode: p.trackingCode }),
      },
    });
  });

  domainEvents.subscribe('EMERGENCY_PUBLISHED', async (p) => {
    const students = await prisma.user.findMany({ where: { role: 'STUDENT', isActive: true }, select: { id: true } });
    if (students.length > 0) {
      await prisma.notification.createMany({
        data: students.map((s) => ({
          userId: s.id,
          title: `EMERGENCY NOTICE: ${p.title}`,
          message: 'Please review and acknowledge this safety announcement immediately.',
          category: 'NOTICE',
          link: '/student/notices',
        })),
      });
    }
    await prisma.auditLog.create({
      data: {
        actorId: p.actorId,
        action: 'EMERGENCY_NOTICE_PUBLISHED',
        entityType: 'Notice',
        entityId: p.noticeId,
        detailsJson: JSON.stringify({ title: p.title }),
      },
    });
  });
}
