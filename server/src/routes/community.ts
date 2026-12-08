import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/security.js';

const router = Router();

const eventSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(6).max(600),
  category: z.enum(['SPORTS', 'CULTURAL', 'PEER_LEARNING', 'COMMUNITY']),
  location: z.string().min(2).max(100),
  startTime: z.string(),
  endTime: z.string(),
  capacity: z.number().int().min(2).max(500).default(40),
});

const suggestionSchema = z.object({
  title: z.string().min(4).max(120),
  description: z.string().min(6).max(600),
  category: z.string().min(2).max(40),
});

const pollSchema = z.object({
  question: z.string().min(6).max(200),
  category: z.enum(['MESS', 'HOSTEL', 'COMMUNITY']),
  options: z.array(z.string().min(1)).min(2).max(6),
  closesAt: z.string(),
});

const studyPartnerSchema = z.object({
  subjects: z.string().min(2).max(200),
  learningInterests: z.string().min(2).max(300),
  studyMethod: z.enum(['SILENT_CO_STUDY', 'GROUP_DISCUSSION', 'PROBLEM_SOLVING', 'PEER_TUTORING']),
  helpPreferences: z.string().min(2).max(200),
  availability: z.string().min(2).max(120),
  isOptedIn: z.boolean(),
});

router.get('/events', authenticate, async (req, res, next) => {
  try {
    const events = await prisma.event.findMany({
      include: {
        organizer: { select: { fullName: true } },
        registrations: { select: { userId: true } },
      },
      orderBy: { startTime: 'asc' },
    });
    res.json({
      events: events.map((e) => ({
        ...e,
        registrationCount: e.registrations.length,
        registeredByMe: e.registrations.some((r) => r.userId === req.user!.id),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/events', authenticate, requireRole('ADMIN'), validateBody(eventSchema), async (req, res, next) => {
  try {
    const ev = await prisma.event.create({
      data: {
        title: req.body.title,
        description: req.body.description,
        category: req.body.category,
        location: req.body.location,
        startTime: new Date(req.body.startTime),
        endTime: new Date(req.body.endTime),
        capacity: req.body.capacity,
        organizerId: req.user!.id,
      },
    });
    res.status(201).json({ event: ev });
  } catch (err) {
    next(err);
  }
});

router.post('/events/:id/register', authenticate, async (req, res, next) => {
  try {
    const event = await prisma.event.findUnique({
      where: { id: String(req.params.id) },
      include: { registrations: true },
    });
    if (!event) {
      res.status(404).json({ error: 'Event not found.' });
      return;
    }
    const already = event.registrations.find((r) => r.userId === req.user!.id);
    if (already) {
      await prisma.eventRegistration.delete({ where: { id: already.id } });
      res.json({ registered: false });
      return;
    }
    if (event.registrations.length >= event.capacity) {
      res.status(409).json({ error: 'Event capacity reached.' });
      return;
    }
    await prisma.eventRegistration.create({
      data: { eventId: event.id, userId: req.user!.id },
    });
    res.status(201).json({ registered: true });
  } catch (err) {
    next(err);
  }
});

router.get('/suggestions', authenticate, async (req, res, next) => {
  try {
    const suggestions = await prisma.suggestion.findMany({
      include: {
        user: { select: { fullName: true } },
        votes: { select: { userId: true, value: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      suggestions: suggestions.map((s) => ({
        ...s,
        voteCount: s.votes.reduce((sum, v) => sum + v.value, 0),
        votedByMe: s.votes.some((v) => v.userId === req.user!.id),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/suggestions', authenticate, validateBody(suggestionSchema), async (req, res, next) => {
  try {
    const suggestion = await prisma.suggestion.create({
      data: { ...req.body, userId: req.user!.id },
    });
    res.status(201).json({ suggestion });
  } catch (err) {
    next(err);
  }
});

router.post('/suggestions/:id/vote', authenticate, async (req, res, next) => {
  try {
    const existing = await prisma.suggestionVote.findUnique({
      where: { suggestionId_userId: { suggestionId: String(req.params.id), userId: req.user!.id } },
    });
    if (existing) {
      await prisma.suggestionVote.delete({ where: { id: existing.id } });
      res.json({ voted: false });
      return;
    }
    await prisma.suggestionVote.create({
      data: { suggestionId: String(req.params.id), userId: req.user!.id, value: 1 },
    });
    res.json({ voted: true });
  } catch (err) {
    next(err);
  }
});

router.patch('/suggestions/:id', authenticate, requireRole('ADMIN'), async (req, res, next) => {
  try {
    const body = z
      .object({
        status: z.enum(['UNDER_REVIEW', 'PLANNED', 'IMPLEMENTED', 'DECLINED']),
        adminResponse: z.string().max(400).default(''),
      })
      .parse(req.body);
    const updated = await prisma.suggestion.update({
      where: { id: String(req.params.id) },
      data: body,
    });
    res.json({ suggestion: updated });
  } catch (err) {
    next(err);
  }
});

router.get('/polls', authenticate, async (req, res, next) => {
  try {
    const polls = await prisma.poll.findMany({
      include: { votes: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      polls: polls.map((p) => {
        const options = JSON.parse(p.optionsJson) as string[];
        const counts = options.map((_, idx) => p.votes.filter((v) => v.optionIndex === idx).length);
        const myVote = p.votes.find((v) => v.userId === req.user!.id)?.optionIndex ?? null;
        return {
          id: p.id,
          question: p.question,
          category: p.category,
          options,
          counts,
          totalVotes: p.votes.length,
          myVote,
          closesAt: p.closesAt,
          isActive: p.isActive,
        };
      }),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/polls', authenticate, requireRole('ADMIN'), validateBody(pollSchema), async (req, res, next) => {
  try {
    const poll = await prisma.poll.create({
      data: {
        question: req.body.question,
        category: req.body.category,
        optionsJson: JSON.stringify(req.body.options),
        closesAt: new Date(req.body.closesAt),
        createdById: req.user!.id,
      },
    });
    res.status(201).json({ poll });
  } catch (err) {
    next(err);
  }
});

router.post('/polls/:id/vote', authenticate, async (req, res, next) => {
  try {
    const optionIndex = z.number().int().min(0).max(10).parse(req.body.optionIndex);
    const vote = await prisma.pollVote.upsert({
      where: { pollId_userId: { pollId: String(req.params.id), userId: req.user!.id } },
      update: { optionIndex },
      create: { pollId: String(req.params.id), userId: req.user!.id, optionIndex },
    });
    res.json({ vote });
  } catch (err) {
    next(err);
  }
});

router.get('/study-partners', authenticate, async (req, res, next) => {
  try {
    const [peers, mine] = await Promise.all([
      prisma.studyPartnerProfile.findMany({
        where: { isOptedIn: true },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              avatarColor: true,
              studentProfile: {
                select: {
                  department: true,
                  yearOfStudy: true,
                  room: { select: { floor: { select: { block: { select: { code: true } } } } } },
                },
              },
            },
          },
        },
      }),
      prisma.studyPartnerProfile.findUnique({ where: { userId: req.user!.id } }),
    ]);

    res.json({
      peers,
      myProfile: mine,
      privacyNote: 'Only voluntarily opted-in academic interests are shared; room numbers and emails remain private.',
    });
  } catch (err) {
    next(err);
  }
});

router.put('/study-partners/me', authenticate, requireRole('STUDENT'), validateBody(studyPartnerSchema), async (req, res, next) => {
  try {
    const profile = await prisma.studyPartnerProfile.upsert({
      where: { userId: req.user!.id },
      update: req.body,
      create: { ...req.body, userId: req.user!.id },
    });
    res.json({ profile });
  } catch (err) {
    next(err);
  }
});

export default router;
