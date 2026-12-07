import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface WriteAuditLogInput {
  actorEmail: string;
  actorUnit: string;
  action: string;
  entityType: string;
  entityId: string;
  beforeState?: unknown;
  afterState?: unknown;
}

export async function writeAuditLog(input: WriteAuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorEmail: input.actorEmail,
        actorUnit: input.actorUnit,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId,
        beforeState:
          input.beforeState !== undefined
            ? (JSON.parse(JSON.stringify(input.beforeState)) as Prisma.InputJsonValue)
            : Prisma.JsonNull,
        afterState:
          input.afterState !== undefined
            ? (JSON.parse(JSON.stringify(input.afterState)) as Prisma.InputJsonValue)
            : Prisma.JsonNull,
      },
    });
  } catch (err) {
    console.error("Failed to write AuditLog:", err);
  }
}
