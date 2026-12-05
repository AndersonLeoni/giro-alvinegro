import type { Prisma } from '@giro-alvinegro/database';

export async function writeAudit(
  transaction: Prisma.TransactionClient,
  input: {
    actorId?: string | null;
    action: string;
    targetType: string;
    targetId: string;
    metadata?: Record<string, string | number | boolean | null>;
    idempotencyKey?: string;
  },
) {
  return transaction.auditLog.create({
    data: {
      actorId: input.actorId,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      idempotencyKey: input.idempotencyKey,
      metadata: input.metadata as Prisma.InputJsonValue | undefined,
    },
  });
}
