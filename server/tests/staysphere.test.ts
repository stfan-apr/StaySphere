import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import {
  calculateFacilityUtilization,
  calculateSustainabilityScore,
  computeComplaintStats,
  computeQueuePositions,
  estimateMealDemand,
} from '../src/paradigms/fp/calculations.js';
import { AdminEntity, StaffEntity, StudentEntity } from '../src/paradigms/oop/entities.js';

const app = createApp();

let studentAgent: ReturnType<typeof request.agent>;
let secondStudentAgent: ReturnType<typeof request.agent>;
let adminAgent: ReturnType<typeof request.agent>;

beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  studentAgent = request.agent(app);
  secondStudentAgent = request.agent(app);
  adminAgent = request.agent(app);
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('1. Authentication & Role-Based Access Control', () => {
  it('rejects unauthenticated requests to protected endpoints', async () => {
    const res = await request(app).get('/api/dashboard/student');
    expect(res.status).toBe(401);
  });

  it('rejects invalid student credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'aarav.mehta@staysphere.edu',
      password: 'WrongPassword123',
      expectedRole: 'STUDENT',
    });
    expect(res.status).toBe(401);
  });

  it('authenticates student and enforces role portal separation', async () => {
    const wrongTab = await request(app).post('/api/auth/login').send({
      email: 'aarav.mehta@staysphere.edu',
      password: 'Student@123',
      expectedRole: 'ADMIN',
    });
    expect(wrongTab.status).toBe(403);

    const ok = await studentAgent.post('/api/auth/login').send({
      email: 'aarav.mehta@staysphere.edu',
      password: 'Student@123',
      expectedRole: 'STUDENT',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.user.role).toBe('STUDENT');

    const ok2 = await secondStudentAgent.post('/api/auth/login').send({
      email: 'diya.sharma@staysphere.edu',
      password: 'Student@123',
      expectedRole: 'STUDENT',
    });
    expect(ok2.status).toBe(200);
  });

  it('authenticates administrator and blocks student access to admin endpoints', async () => {
    const forbidden = await studentAgent.get('/api/admin/students');
    expect(forbidden.status).toBe(403);

    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'warden.admin@staysphere.edu',
      password: 'Admin@1234',
      expectedRole: 'ADMIN',
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('ADMIN');

    const allowed = await adminAgent.get('/api/admin/students');
    expect(allowed.status).toBe(200);
    expect(allowed.body.students.length).toBeGreaterThan(0);
  });
});

describe('2. FairQueue Laundry FIFO, Duplicate Prevention & Cancellation', () => {
  let targetMachineId: string;
  let aaravEntryId: string;

  it('allows joining an available machine, prevents duplicates, and preserves FIFO order', async () => {
    const machinesRes = await studentAgent.get('/api/laundry/machines');
    expect(machinesRes.status).toBe(200);
    const availableMachine = machinesRes.body.machines.find((m: any) => m.status === 'AVAILABLE');
    expect(availableMachine).toBeTruthy();
    targetMachineId = availableMachine.id;

    // Student 1 joins -> becomes ACTIVE #1
    const join1 = await studentAgent.post(`/api/laundry/machines/${targetMachineId}/join`).send({ notes: 'Test load 1' });
    expect(join1.status).toBe(201);
    expect(join1.body.entry.position).toBe(1);
    aaravEntryId = join1.body.entry.id;

    // Duplicate attempt by same student -> 409 Conflict
    const dup = await studentAgent.post(`/api/laundry/machines/${targetMachineId}/join`).send({});
    expect(dup.status).toBe(409);

    // Student 2 joins -> becomes WAITING #2
    const join2 = await secondStudentAgent.post(`/api/laundry/machines/${targetMachineId}/join`).send({ notes: 'Test load 2' });
    expect(join2.status).toBe(201);
    expect(join2.body.entry.position).toBe(2);
  });

  it('cancels/completes active entry, promotes next FIFO resident, and creates notification', async () => {
    const cancelRes = await studentAgent.post(`/api/laundry/entries/${aaravEntryId}/cancel`);
    expect(cancelRes.status).toBe(200);

    // Give async event bus listener a brief tick to persist notification
    await new Promise((r) => setTimeout(r, 150));

    const machinesAfter = await secondStudentAgent.get('/api/laundry/machines');
    const machine = machinesAfter.body.machines.find((m: any) => m.id === targetMachineId);
    expect(machine.queue.length).toBe(1);
    expect(machine.queue[0].status).toBe('ACTIVE');
    expect(machine.queue[0].position).toBe(1);

    const notesRes = await secondStudentAgent.get('/api/notifications');
    expect(notesRes.body.notifications.some((n: any) => n.category === 'LAUNDRY')).toBe(true);

    // Clean up second student entry
    await secondStudentAgent.post(`/api/laundry/entries/${machine.queue[0].id}/cancel`);
  });
});

describe('3. Facility Booking Conflict & Concurrency Safety', () => {
  it('prevents overlapping bookings and handles concurrent booking attempts safely', async () => {
    const facRes = await studentAgent.get('/api/facilities');
    const court = facRes.body.facilities.find((f: any) => f.category === 'SPORTS');
    expect(court).toBeTruthy();

    const testDate = '2026-12-28';
    const payload = {
      facilityId: court.id,
      date: testDate,
      startHour: 15,
      endHour: 16,
      purpose: 'Concurrency test match',
    };

    const [res1, res2] = await Promise.all([
      studentAgent.post('/api/facilities/bookings').send(payload),
      secondStudentAgent.post('/api/facilities/bookings').send(payload),
    ]);

    const statuses = [res1.status, res2.status].sort();
    expect(statuses).toEqual([201, 409]);

    const createdBooking = res1.status === 201 ? res1.body.booking : res2.body.booking;

    // Sequential overlapping attempt by same user should also be rejected with 409
    const sameUser = res1.status === 201 ? studentAgent : secondStudentAgent;
    const overlap = await sameUser.post('/api/facilities/bookings').send({
      facilityId: court.id,
      date: testDate,
      startHour: 15,
      endHour: 17,
      purpose: 'Overlapping slot',
    });
    expect(overlap.status).toBe(409);

    await adminAgent.post(`/api/facilities/bookings/${createdBooking.id}/cancel`);
  });
});

describe('4. HostelPulse Complaint Transitions & Overdue SLA Escalation', () => {
  it('escalates overdue tickets and rejects invalid state transitions after RESOLVED', async () => {
    const aarav = await prisma.user.findUniqueOrThrow({ where: { email: 'aarav.mehta@staysphere.edu' } });
    const overdue = await prisma.complaint.create({
      data: {
        ticketNumber: `HP-TEST-${Date.now()}`,
        userId: aarav.id,
        category: 'ELECTRICAL',
        title: 'Test overdue SLA lamp',
        description: 'Synthetic overdue ticket for automated escalation verification.',
        location: 'Block A',
        priority: 'MEDIUM',
        status: 'OPEN',
        slaDueAt: new Date(Date.now() - 3600000),
      },
    });

    const escRes = await adminAgent.post('/api/complaints/escalate-overdue');
    expect(escRes.status).toBe(200);
    expect(escRes.body.escalatedCount).toBeGreaterThanOrEqual(1);
    expect(escRes.body.escalatedIds).toContain(overdue.id);

    // Create a complaint, resolve it, then try invalid transition RESOLVED -> OPEN
    const created = await studentAgent.post('/api/complaints').send({
      category: 'CLEANING',
      title: 'Test corridor cleaning ticket',
      location: 'Block A Floor 2',
      priority: 'LOW',
      description: 'Automated test verification ticket description.',
    });
    expect(created.status).toBe(201);
    const ticketId = created.body.complaint.id;

    const resolved = await adminAgent.patch(`/api/complaints/${ticketId}`).send({ status: 'RESOLVED' });
    expect(resolved.status).toBe(200);

    const invalid = await adminAgent.patch(`/api/complaints/${ticketId}`).send({ status: 'OPEN' });
    expect(invalid.status).toBe(400);
  });
});

describe('5. Validation, Sanitization & Notification Creation', () => {
  it('rejects malformed payloads and strips XSS script payloads', async () => {
    const bad = await studentAgent.post('/api/marketplace').send({
      title: 'A',
      description: 'short',
      category: 'BOOKS',
      listingType: 'SELL',
    });
    expect(bad.status).toBe(400);

    const xssRes = await studentAgent.post('/api/marketplace').send({
      title: 'Clean Textbook <script>alert(1)</script>',
      description: 'Valid book description for paradigm testing.',
      category: 'BOOKS',
      listingType: 'DONATE',
      handoverSpot: 'Reception Desk',
    });
    expect(xssRes.status).toBe(201);
    expect(xssRes.body.listing.title).not.toContain('<script>');
  });
});

describe('6. Programming Paradigms (OOP Polymorphism & Pure FP Calculations)', () => {
  it('verifies OOP inheritance and polymorphic dispatch', () => {
    const s = new StudentEntity('1', 's@edu', 'Student', 'STU-1', 'A-101');
    const a = new AdminEntity('2', 'a@edu', 'Admin', 'Warden');
    const st = new StaffEntity('3', 'st@edu', 'Staff', 'PLUMBING');

    expect(s.getDashboardRoute()).toBe('/student/dashboard');
    expect(a.getDashboardRoute()).toBe('/admin/dashboard');
    expect(st.getDashboardRoute()).toBe('/staff/dashboard');
    expect(s.canAccessAdminConsole()).toBe(false);
    expect(a.canAccessAdminConsole()).toBe(true);
  });

  it('verifies deterministic pure FP calculations for queue, utilization, sustainability, and mess', () => {
    const positions = computeQueuePositions(
      [
        { id: '2', userId: 'u2', status: 'WAITING', joinedAt: '2026-12-06T10:05:00Z' },
        { id: '1', userId: 'u1', status: 'ACTIVE', joinedAt: '2026-12-06T10:00:00Z', startedAt: '2026-12-06T10:01:00Z' },
      ],
      40,
      new Date('2026-12-06T10:11:00Z'),
    );
    expect(positions[0].position).toBe(1);
    expect(positions[1].position).toBe(2);
    expect(positions[1].estimatedWaitMinutes).toBe(30);

    const util = calculateFacilityUtilization(
      [{ startHour: 10, endHour: 12, status: 'CONFIRMED' }],
      8,
      18,
      1,
    );
    expect(util).toBe(20);

    const stats = computeComplaintStats([
      { status: 'RESOLVED', category: 'WIFI', escalated: false, createdAt: '2026-12-06T08:00:00Z', resolvedAt: '2026-12-06T12:00:00Z' },
      { status: 'OPEN', category: 'WIFI', escalated: true, createdAt: '2026-12-06T09:00:00Z' },
    ]);
    expect(stats.total).toBe(2);
    expect(stats.avgResolutionHours).toBe(4);

    const score = calculateSustainabilityScore({
      baselineWater: 1000,
      currentWater: 900,
      baselineElectricity: 500,
      currentElectricity: 450,
      resolvedEcoReports: 2,
      challengeParticipants: 4,
    });
    expect(score.score).toBe(95);

    const demand = estimateMealDemand([40, 44, 36], 50);
    expect(demand.estimatedServings).toBe(40);
    expect(demand.isEstimate).toBe(true);
  });
});

describe('7. Utility Provenance & Mess Privacy Controls', () => {
  it('tags utility readings explicitly and keeps mess analytics aggregate-only', async () => {
    const green = await adminAgent.get('/api/green/overview');
    expect(green.status).toBe(200);
    expect(green.body.readings.some((r: any) => r.sourceType === 'VERIFIED_MANUAL')).toBe(true);
    expect(green.body.readings.some((r: any) => r.sourceType === 'DEMO_BASELINE')).toBe(true);

    const mess = await adminAgent.get('/api/mess/analytics');
    expect(mess.status).toBe(200);
    expect(mess.body.forecasts.length).toBe(4);
    expect(JSON.stringify(mess.body.forecasts)).not.toContain('aarav.mehta@staysphere.edu');
  });
});
