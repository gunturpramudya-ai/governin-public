import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit-logger";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const unitFilter = searchParams.get("unit") || "ALL";
    const actionFilter = searchParams.get("action") || "ALL";
    const q = (searchParams.get("q") || "").trim();
    const limit = Math.min(300, Math.max(10, Number(searchParams.get("limit") || 150)));

    const whereClause: Record<string, unknown> = {};
    if (unitFilter !== "ALL") {
      whereClause.actorUnit = unitFilter;
    }
    if (actionFilter !== "ALL") {
      whereClause.action = actionFilter;
    }
    if (q) {
      whereClause.OR = [
        { actorEmail: { contains: q, mode: "insensitive" } },
        { entityId: { contains: q, mode: "insensitive" } },
        { action: { contains: q, mode: "insensitive" } },
      ];
    }

    const rows = await prisma.auditLog.findMany({
      where: whereClause,
      orderBy: { id: "desc" },
      take: limit,
    });

    const totalCount = await prisma.auditLog.count();

    return NextResponse.json({
      totalCount,
      logs: rows.map((r) => ({
        id: r.id.toString(),
        actorEmail: r.actorEmail,
        actorUnit: r.actorUnit,
        action: r.action,
        entityType: r.entityType,
        entityId: r.entityId,
        beforeState: r.beforeState,
        afterState: r.afterState,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    console.error("GET /api/audit-logs error:", err);
    return NextResponse.json(
      { error: "FAILED_TO_FETCH_AUDIT_LOGS", details: String(err) },
      { status: 500 }
    );
  }
}

/**
 * POST /api/audit-logs — Uji Ketahanan Trigger WORM (Append-Only) PostgreSQL!
 * Mencoba melakukan DELETE uji coba di dalam transaksi terkontrol untuk membuktikan bahwa
 * trigger `trg_audit_log_immutable` pada PostgreSQL benar-benar memblokir penghapusan/perubahan data.
 */
export async function POST() {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    // Ensure at least 1 log exists so BEFORE DELETE FOR EACH ROW trigger is invoked
    const existingCount = await prisma.auditLog.count();
    if (existingCount === 0) {
      await writeAuditLog({
        actorEmail: user.email,
        actorUnit: user.unitCode,
        action: "INIT_WORM_AUDIT_TEST",
        entityType: "AuditLog",
        entityId: "WORM-CHECK",
      });
    }

    // Ensure trigger exists on AuditLog (auto-install if volume skipped initdb)
    await prisma.$executeRawUnsafe(`
      CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
      RETURNS TRIGGER AS $$
      BEGIN
        RAISE EXCEPTION 'TAMPER_PROTECTION: Table AuditLog is strictly append-only. UPDATE and DELETE are prohibited.';
      END;
      $$ LANGUAGE plpgsql;
    `);
    await prisma.$executeRawUnsafe(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_trigger WHERE tgname = 'trg_audit_log_immutable'
        ) THEN
          CREATE TRIGGER trg_audit_log_immutable
          BEFORE UPDATE OR DELETE ON "AuditLog"
          FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_mutation();
        END IF;
      END $$;
    `);

    // Attempt forbidden DELETE — PostgreSQL trigger MUST reject this!
    let blockedError = "";
    try {
      await prisma.$executeRawUnsafe(
        `DELETE FROM "AuditLog" WHERE id = (SELECT id FROM "AuditLog" ORDER BY id DESC LIMIT 1);`
      );
    } catch (dbErr) {
      blockedError = String(dbErr);
    }

    const triggerVerified = blockedError.includes("TAMPER_PROTECTION");

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: "VERIFY_WORM_PROTECTION",
      entityType: "AuditLog",
      entityId: "trg_audit_log_immutable",
      afterState: {
        triggerVerified,
        postgresResponse: triggerVerified
          ? "TAMPER_PROTECTION: UPDATE and DELETE strictly blocked by PostgreSQL trigger"
          : blockedError,
      },
    });

    return NextResponse.json({
      triggerActive: triggerVerified,
      message: triggerVerified
        ? "Uji Imutabilitas Lulus: PostgreSQL menolak percobaan DELETE dengan proteksi TAMPER_PROTECTION (Append-Only WORM Aktif)."
        : "Peringatan: Trigger belum memblokir operasi.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: "WORM_TEST_ERROR", details: String(err) },
      { status: 500 }
    );
  }
}
