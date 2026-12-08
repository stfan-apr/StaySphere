import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { errorHandler, sanitizeRequestBody } from './middleware/security.js';
import { UPLOADS_DIR } from './middleware/upload.js';
import { registerDomainEventListeners } from './paradigms/events/eventBus.js';
import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import laundryRoutes from './routes/laundry.js';
import facilityRoutes from './routes/facilities.js';
import complaintRoutes from './routes/complaints.js';
import parcelRoutes from './routes/parcels.js';
import resourceRoutes from './routes/resources.js';
import messRoutes from './routes/mess.js';
import lostFoundRoutes from './routes/lostFound.js';
import marketplaceRoutes from './routes/marketplace.js';
import noticeRoutes from './routes/notices.js';
import greenRoutes from './routes/green.js';
import safetyRoutes from './routes/safety.js';
import communityRoutes from './routes/community.js';
import notificationRoutes from './routes/notifications.js';
import adminRoutes from './routes/admin.js';
import { prisma } from './lib/prisma.js';

export function createApp() {
  registerDomainEventListeners();

  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const configured = process.env.CLIENT_ORIGIN;
        if (configured && origin === configured) return callback(null, true);
        if (origin.endsWith('.vercel.app') || origin.startsWith('http://localhost:')) {
          return callback(null, true);
        }
        return callback(null, !configured);
      },
      credentials: true,
    }),
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeRequestBody);

  // Serve validated uploaded images safely with nosniff
  app.use(
    '/uploads',
    (_req, res, next) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      next();
    },
    express.static(UPLOADS_DIR),
  );

  app.get('/api/health', async (_req, res) => {
    const [blocksCount, facilitiesCount] = await Promise.all([
      prisma.hostelBlock.count(),
      prisma.facility.count(),
    ]);
    res.json({
      status: 'ok',
      service: 'StaySphere API',
      timestamp: new Date().toISOString(),
      blocksCount,
      facilitiesCount,
    });
  });

  // Public blocks/rooms list for student registration room picker
  app.get('/api/public/rooms', async (_req, res, next) => {
    try {
      const blocks = await prisma.hostelBlock.findMany({
        include: {
          floors: {
            include: { rooms: { orderBy: { roomNumber: 'asc' } } },
            orderBy: { floorNumber: 'asc' },
          },
        },
        orderBy: { code: 'asc' },
      });
      res.json({ blocks });
    } catch (err) {
      next(err);
    }
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/laundry', laundryRoutes);
  app.use('/api/facilities', facilityRoutes);
  app.use('/api/complaints', complaintRoutes);
  app.use('/api/parcels', parcelRoutes);
  app.use('/api/resources', resourceRoutes);
  app.use('/api/mess', messRoutes);
  app.use('/api/lost-found', lostFoundRoutes);
  app.use('/api/marketplace', marketplaceRoutes);
  app.use('/api/notices', noticeRoutes);
  app.use('/api/green', greenRoutes);
  app.use('/api/safety', safetyRoutes);
  app.use('/api/community', communityRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);
  return app;
}

const defaultApp = createApp();
export default defaultApp;
