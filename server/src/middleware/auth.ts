import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma.js';
import { createUserEntity, type BaseUser, type UserRole } from '../paradigms/oop/entities.js';

export interface AuthTokenPayload {
  sub: string;
  role: UserRole;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        fullName: string;
        role: UserRole;
        entity: BaseUser;
      };
    }
  }
}

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET must be set to a secure random string in production.');
    }
    return 'staysphere-dev-fallback-secret-key-2026';
  }
  return secret;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: (process.env.JWT_EXPIRES_IN ?? '7d') as jwt.SignOptions['expiresIn'],
  });
}

export function setAuthCookie(res: Response, token: string): void {
  res.cookie('staysphere_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie('staysphere_token', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
  });
}

export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const cookieToken = req.cookies?.staysphere_token as string | undefined;
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
    const token = cookieToken || bearerToken;

    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const decoded = jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
    const dbUser = await prisma.user.findUnique({
      where: { id: decoded.sub },
      include: {
        studentProfile: { include: { room: { include: { floor: { include: { block: true } } } } } },
        adminProfile: true,
        staffProfile: true,
      },
    });

    if (!dbUser || !dbUser.isActive) {
      res.status(401).json({ error: 'Account inactive or not found.' });
      return;
    }

    const roomLabel = dbUser.studentProfile?.room
      ? `${dbUser.studentProfile.room.floor.block.code} · ${dbUser.studentProfile.room.roomNumber}`
      : 'Unassigned';

    const entity = createUserEntity({
      id: dbUser.id,
      email: dbUser.email,
      fullName: dbUser.fullName,
      role: dbUser.role,
      studentCode: dbUser.studentProfile?.studentCode,
      roomLabel,
      adminTitle: dbUser.adminProfile?.title,
      specialty: dbUser.staffProfile?.specialty,
    });

    req.user = {
      id: dbUser.id,
      email: dbUser.email,
      fullName: dbUser.fullName,
      role: dbUser.role as UserRole,
      entity,
    };

    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
      return;
    }
    next();
  };
}
