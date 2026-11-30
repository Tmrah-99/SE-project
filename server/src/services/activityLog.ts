import { prisma } from '../config/prisma';
import { AuthUser } from '../types';

export interface ActivityEntry {
  actor?: Pick<AuthUser, 'id' | 'email' | 'role'> | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
}

/** Records an administrative or security event in the audit log without breaking caller flows. */
export const recordActivity = async (entry: ActivityEntry): Promise<void> => {
  try {
    await prisma.activityLog.create({
      data: {
        actorId: entry.actor?.id ?? null,
        actorEmail: entry.actor?.email ?? null,
        actorRole: entry.actor?.role ?? null,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId ?? null,
        details: entry.details ?? null,
      },
    });
  } catch (err) {
    console.error('Failed to record activity log:', err);
  }
};

/** Returns the singleton platform settings row, creating defaults if missing. */
export const getOrCreateSystemSettings = async () => {
  return prisma.systemSettings.upsert({
    where: { id: 'default' },
    update: {},
    create: { id: 'default' },
  });
};
