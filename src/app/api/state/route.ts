import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureGovernanceDbSeeded } from "@/lib/db-bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await ensureGovernanceDbSeeded();

    const [activities, customQuestions, capas, skeps, dfProfile, auditCount, baCount, evidenceCount] =
      await Promise.all([
        prisma.governanceActivityState.findMany(),
        prisma.governanceCustomQuestion.findMany({ orderBy: { createdAt: "desc" } }),
        prisma.governanceCapaTicket.findMany({
          orderBy: { createdAt: "desc" },
        }),
        prisma.governanceSkepSnapshot.findMany({
          orderBy: { createdAt: "asc" },
        }),
        prisma.designFactorProfile.findUnique({
          where: { code: ACTIVE_ORG_PROFILE.designFactorProfileCode },
        }),
        prisma.auditLog.count(),
        prisma.officialBeritaAcara.count(),
        prisma.evidenceVaultFile.count(),
      ]);

    const activeSkepRow = skeps.find((s) => s.isActive) ?? skeps[0];

    return NextResponse.json({
      dbConnected: true,
      syncedAt: new Date().toISOString(),
      activities,
      customQuestions,
      capas,
      skeps: skeps.map((s) => ({
        id: s.id,
        skepNumber: s.skepNumber,
        title: s.title,
        effectiveDate: s.effectiveDate,
        status: s.status,
        units: s.unitsJson,
      })),
      activeSkepId: activeSkepRow?.id ?? ACTIVE_ORG_PROFILE.primaryCharterId,
      designFactors: dfProfile?.factorsJson ?? null,
      auditCount,
      baCount,
      evidenceCount,
    });
  } catch (err) {
    console.error("GET /api/state PostgreSQL error:", err);
    return NextResponse.json(
      {
        dbConnected: false,
        error: "DB_UNREACHABLE",
        details: String(err),
      },
      { status: 503 }
    );
  }
}
