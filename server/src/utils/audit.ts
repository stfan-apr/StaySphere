import { prisma } from '../lib/prisma.js';

export async function recordAuditLog(params: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorId: params.actorId,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      detailsJson: JSON.stringify(params.details ?? {}),
      ipAddress: params.ipAddress ?? '127.0.0.1',
    },
  });
}
