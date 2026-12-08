import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { authenticate, clearAuthCookie, setAuthCookie, signAuthToken } from '../middleware/auth.js';
import { authRateLimiter, validateBody } from '../middleware/security.js';
import { createUserEntity } from '../paradigms/oop/entities.js';
import { recordAuditLog } from '../utils/audit.js';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  expectedRole: z.enum(['STUDENT', 'ADMIN', 'STAFF']).optional(),
});

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
  fullName: z.string().min(2).max(80),
  studentCode: z.string().min(3).max(30),
  department: z.string().min(2).max(80),
  yearOfStudy: z.number().int().min(1).max(6),
  roomId: z.string().optional(),
  dietaryPreference: z.enum(['VEG', 'NON_VEG', 'VEGAN', 'JAIN']).default('VEG'),
});

const profileUpdateSchema = z.object({
  fullName: z.string().min(2).max(80).optional(),
  bio: z.string().max(400).optional(),
  dietaryPreference: z.enum(['VEG', 'NON_VEG', 'VEGAN', 'JAIN']).optional(),
  notifyEmail: z.boolean().optional(),
  notifyInApp: z.boolean().optional(),
  reducedMotion: z.boolean().optional(),
});

const resetPasswordSchema = z.object({
  email: z.string().email(),
  currentPassword: z.string().min(6).optional(),
  newPassword: z.string().min(8),
  resetCode: z.string().optional(),
});

function serializeUserResponse(user: any) {
  const roomLabel = user.studentProfile?.room
    ? `${user.studentProfile.room.floor.block.code} · ${user.studentProfile.room.roomNumber}`
    : 'Unassigned';

  const entity = createUserEntity({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    studentCode: user.studentProfile?.studentCode,
    roomLabel,
    adminTitle: user.adminProfile?.title,
    specialty: user.staffProfile?.specialty,
  });

  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    avatarColor: user.avatarColor,
    profileReady: user.profileReady,
    dashboardRoute: entity.getDashboardRoute(),
    displayBadge: entity.getDisplayBadge(),
    permissions: entity.getPermissions(),
    studentProfile: user.studentProfile ?? null,
    adminProfile: user.adminProfile ?? null,
    staffProfile: user.staffProfile ?? null,
  };
}

router.get('/demo-accounts', (_req, res) => {
  if (process.env.ENABLE_DEMO_ACCOUNTS !== 'true') {
    res.json({ enabled: false, accounts: [] });
    return;
  }
  res.json({
    enabled: true,
    note: 'Development synthetic demo accounts only. Disabled when ENABLE_DEMO_ACCOUNTS != true.',
    accounts: [
      { role: 'STUDENT', label: 'Aarav Mehta (Student · Block A-204)', email: 'aarav.mehta@staysphere.edu', password: 'Student@123' },
      { role: 'STUDENT', label: 'Diya Sharma (Student · Block A-205)', email: 'diya.sharma@staysphere.edu', password: 'Student@123' },
      { role: 'ADMIN', label: 'Dr. Meera Nair (Hostel Admin)', email: 'warden.admin@staysphere.edu', password: 'Admin@1234' },
      { role: 'STAFF', label: 'Ravi Deshmukh (Maintenance Staff)', email: 'ravi.tech@staysphere.edu', password: 'Staff@1234' },
    ],
  });
});

router.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password, expectedRole } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        studentProfile: { include: { room: { include: { floor: { include: { block: true } } } } } },
        adminProfile: true,
        staffProfile: true,
      },
    });

    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: 'Your account has been deactivated. Contact the warden office.' });
      return;
    }

    if (expectedRole && user.role !== expectedRole) {
      res.status(403).json({
        error: `Please sign in using the ${user.role.toLowerCase()} login tab.`,
      });
      return;
    }

    const token = signAuthToken({
      sub: user.id,
      role: user.role as 'STUDENT' | 'ADMIN' | 'STAFF',
      email: user.email,
    });
    setAuthCookie(res, token);

    if (user.role === 'ADMIN') {
      await recordAuditLog({
        actorId: user.id,
        action: 'ADMIN_LOGIN',
        entityType: 'User',
        entityId: user.id,
        ipAddress: req.ip,
      });
    }

    res.json({ user: serializeUserResponse(user), token });
  } catch (err) {
    next(err);
  }
});

router.post('/register', authRateLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const data = req.body;
    const existing = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const existingCode = await prisma.studentProfile.findUnique({ where: { studentCode: data.studentCode } });
    if (existingCode) {
      res.status(409).json({ error: 'Student ID code is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const created = await prisma.user.create({
      data: {
        email: data.email.toLowerCase(),
        passwordHash,
        fullName: data.fullName,
        role: 'STUDENT',
        studentProfile: {
          create: {
            studentCode: data.studentCode,
            department: data.department,
            yearOfStudy: data.yearOfStudy,
            roomId: data.roomId || null,
            dietaryPreference: data.dietaryPreference,
          },
        },
      },
      include: {
        studentProfile: { include: { room: { include: { floor: { include: { block: true } } } } } },
        adminProfile: true,
        staffProfile: true,
      },
    });

    const token = signAuthToken({ sub: created.id, role: 'STUDENT', email: created.email });
    setAuthCookie(res, token);
    res.status(201).json({ user: serializeUserResponse(created), token });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', authenticate, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        studentProfile: { include: { room: { include: { floor: { include: { block: true } } } } } },
        adminProfile: true,
        staffProfile: true,
      },
    });
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: serializeUserResponse(user) });
  } catch (err) {
    next(err);
  }
});

router.patch('/profile', authenticate, validateBody(profileUpdateSchema), async (req, res, next) => {
  try {
    const { fullName, bio, dietaryPreference, notifyEmail, notifyInApp, reducedMotion } = req.body;
    await prisma.$transaction(async (tx) => {
      if (fullName) {
        await tx.user.update({ where: { id: req.user!.id }, data: { fullName } });
      }
      if (req.user!.role === 'STUDENT') {
        await tx.studentProfile.update({
          where: { userId: req.user!.id },
          data: {
            ...(bio !== undefined ? { bio } : {}),
            ...(dietaryPreference !== undefined ? { dietaryPreference } : {}),
            ...(notifyEmail !== undefined ? { notifyEmail } : {}),
            ...(notifyInApp !== undefined ? { notifyInApp } : {}),
            ...(reducedMotion !== undefined ? { reducedMotion } : {}),
          },
        });
      }
    });

    const updated = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        studentProfile: { include: { room: { include: { floor: { include: { block: true } } } } } },
        adminProfile: true,
        staffProfile: true,
      },
    });
    res.json({ user: serializeUserResponse(updated) });
  } catch (err) {
    next(err);
  }
});

router.post('/reset-password', authRateLimiter, validateBody(resetPasswordSchema), async (req, res, next) => {
  try {
    const { email, currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      // Avoid account enumeration
      res.json({ ok: true, message: 'If an account matches, password reset instructions have been processed.' });
      return;
    }
    if (currentPassword) {
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        res.status(400).json({ error: 'Current password is incorrect.' });
        return;
      }
      const newHash = await bcrypt.hash(newPassword, 10);
      await prisma.user.update({ where: { id: user.id }, data: { passwordHash: newHash } });
      res.json({ ok: true, message: 'Password updated successfully.' });
      return;
    }
    res.json({
      ok: true,
      message: 'Password reset request logged. In campus production, a verified institutional email token is required before password overwrite.',
    });
  } catch (err) {
    next(err);
  }
});

export default router;
