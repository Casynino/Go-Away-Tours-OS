import 'server-only';
import type { Prisma } from '@prisma/client';
import { db } from './db';

/** Records who did what. Failures here must never break the action being recorded. */
export async function audit(
  userId: string | null,
  action: string,
  entity: string,
  entityId?: string | null,
  meta?: Prisma.InputJsonValue,
) {
  try {
    await db.auditLog.create({ data: { userId, action, entity, entityId: entityId ?? null, meta } });
  } catch (error) {
    console.error('audit log failed', action, entity, error);
  }
}
