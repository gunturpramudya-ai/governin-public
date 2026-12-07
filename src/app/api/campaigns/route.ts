import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  isGovernanceOperator,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit-logger";
import {
  buildBaselineAndCurrentSeedCampaigns,
  CampaignActivitySnapshot,
  CampaignCycleRecord,
  CampaignStatusType,
  formatSemesterLabel,
  generateCampaignCode,
} from "@/lib/campaign-manager";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { GUIDED_QUESTIONS_SEED, INITIAL_CAPA_SEED } from "@/lib/seed-data";
import { computeVerifiedActivityScore } from "@/lib/cobit-engine";
import { MultiLevelScoreMap } from "@/types/cobit";

export const dynamic = "force-dynamic";

function buildDefaultSnapshotFromSeed() {
  const currentActs: CampaignActivitySnapshot[] = GUIDED_QUESTIONS_SEED.map(
    (q) => {
      const vScore = computeVerifiedActivityScore(
        q.sampleDesignScore,
        q.sampleExecutionScore
      );
      return {
        activityId: q.activityId,
        objectiveId: q.objectiveId,
        domain: q.domain,
        objectiveName: q.objectiveName,
        unitCodes: q.targetOrgCodes,
        unitLabel: q.respondentRoleLabel,
        claimScore: q.sampleClaimScore,
        verifiedScore: vScore,
        claimRating:
          q.sampleClaimScore > 85
            ? "F"
            : q.sampleClaimScore > 50
            ? "L"
            : q.sampleClaimScore > 15
            ? "P"
            : "N",
        verifiedRating:
          vScore > 85 ? "F" : vScore > 50 ? "L" : vScore > 15 ? "P" : "N",
        achievedLevel: vScore > 85 ? q.capabilityLevel : 1,
        targetLevel: q.targetLevel,
        designScore: q.sampleDesignScore,
        executionScore: q.sampleExecutionScore,
      };
    }
  );

  return buildBaselineAndCurrentSeedCampaigns({
    skepNumber: ACTIVE_ORG_PROFILE.primaryCharterNumber,
    currentActivities: currentActs,
    currentCapas: INITIAL_CAPA_SEED,
  });
}

async function ensureCampaignsSeeded() {
  const existing = await prisma.governanceCampaignCycle.findMany({
    orderBy: [{ periodYear: "asc" }, { periodSemester: "asc" }],
  });
  if (existing.length > 0) {
    return existing;
  }

  const defaults = buildDefaultSnapshotFromSeed();
  for (const cmp of defaults) {
    await prisma.governanceCampaignCycle.upsert({
      where: { id: cmp.id },
      update: {},
      create: {
        id: cmp.id,
        code: cmp.code,
        name: cmp.name,
        periodYear: cmp.periodYear,
        periodSemester: cmp.periodSemester,
        status: cmp.status,
        isCurrent: cmp.isCurrent,
        skepNumber: cmp.skepNumber,
        startDate: cmp.startDate,
        endDate: cmp.endDate,
        notes: cmp.notes ?? null,
        snapshotJson: cmp.snapshot as unknown as Prisma.InputJsonValue,
        createdBy: "system-seed",
        updatedBy: "system-seed",
      },
    });
  }

  return prisma.governanceCampaignCycle.findMany({
    orderBy: [{ periodYear: "asc" }, { periodSemester: "asc" }],
  });
}

function serializeCampaign(row: {
  id: string;
  code: string;
  name: string;
  periodYear: number;
  periodSemester: number;
  status: string;
  isCurrent: boolean;
  skepNumber: string;
  startDate: string;
  endDate: string;
  notes: string | null;
  snapshotJson: unknown;
  createdBy: string | null;
  updatedBy: string | null;
  updatedAt: Date;
}): CampaignCycleRecord {
  const snap = (row.snapshotJson ?? { activities: [], capas: [] }) as CampaignCycleRecord["snapshot"];
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    periodYear: row.periodYear,
    periodSemester: row.periodSemester === 2 ? 2 : 1,
    status: (row.status as CampaignStatusType) || "ACTIVE",
    isCurrent: Boolean(row.isCurrent),
    skepNumber: row.skepNumber,
    startDate: row.startDate,
    endDate: row.endDate,
    notes: row.notes ?? undefined,
    snapshot: {
      activities: Array.isArray(snap.activities) ? snap.activities : [],
      capas: Array.isArray(snap.capas) ? snap.capas : [],
    },
    createdBy: row.createdBy ?? undefined,
    updatedBy: row.updatedBy ?? undefined,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function GET() {
  try {
    const rows = await ensureCampaignsSeeded();
    const campaigns = rows.map(serializeCampaign);
    const activeCampaign =
      campaigns.find((c) => c.isCurrent) ??
      campaigns[campaigns.length - 1] ??
      null;

    return NextResponse.json({
      campaigns,
      activeCampaignId: activeCampaign?.id ?? null,
    });
  } catch (err) {
    console.error("GET /api/campaigns error:", err);
    return NextResponse.json(
      { error: "FAILED_TO_LOAD_CAMPAIGNS", details: String(err) },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (!user || !isGovernanceOperator(user.role)) {
    return NextResponse.json(
      {
        error: "FORBIDDEN",
        message:
          "Hanya operator tata kelola yang berwenang membuat periode / kampanye asesmen semester baru.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const periodYear = Math.max(2024, Math.min(2035, Number(body.periodYear || 2027)));
    const periodSemester: 1 | 2 = Number(body.periodSemester) === 2 ? 2 : 1;
    const code = String(
      body.code || generateCampaignCode(periodYear, periodSemester)
    )
      .trim()
      .toUpperCase();
    const name = String(
      body.name ||
        `Evaluasi Kapabilitas COBIT 2019 — ${formatSemesterLabel(
          periodYear,
          periodSemester
        )}`
    ).trim();
    const startDate = String(body.startDate || `${periodYear}-${periodSemester === 1 ? "01-04" : "07-01"}`);
    const endDate = String(body.endDate || `${periodYear}-${periodSemester === 1 ? "06-30" : "12-31"}`);
    const notes = body.notes ? String(body.notes).trim() : null;
    const lockPreviousActive = Boolean(body.lockPreviousActive);
    const setAsCurrent = body.setAsCurrent !== false;

    // Capture live snapshot from current operational PostgreSQL state
    const [actRows, capaRows, skepRows] = await Promise.all([
      prisma.governanceActivityState.findMany(),
      prisma.governanceCapaTicket.findMany(),
      prisma.governanceSkepSnapshot.findMany(),
    ]);

    const actStateMap = new Map(actRows.map((a) => [a.activityId, a]));
    const activeSkepRow = skepRows.find((s) => s.isActive) ?? skepRows[0];
    const skepNumber =
      activeSkepRow?.skepNumber || ACTIVE_ORG_PROFILE.primaryCharterNumber;

    const activitiesSnapshot: CampaignActivitySnapshot[] =
      GUIDED_QUESTIONS_SEED.map((q) => {
        const st = actStateMap.get(q.activityId);
        const claimScore = st ? Number(st.claimScore) : q.sampleClaimScore;
        const targetLevel = (st ? Number(st.targetLevel) : q.targetLevel) as 1 | 2 | 3 | 4 | 5;
        const lvlMap = (st?.levelScoresJson ?? {}) as Partial<MultiLevelScoreMap>;
        const l2 = lvlMap[2] ?? {
          designScore: q.sampleDesignScore,
          executionScore: q.sampleExecutionScore,
        };
        const vScore = computeVerifiedActivityScore(
          Number(l2.designScore ?? q.sampleDesignScore),
          Number(l2.executionScore ?? q.sampleExecutionScore)
        );
        return {
          activityId: q.activityId,
          objectiveId: q.objectiveId,
          domain: q.domain,
          objectiveName: q.objectiveName,
          unitCodes: q.targetOrgCodes,
          unitLabel: q.respondentRoleLabel,
          claimScore,
          verifiedScore: vScore,
          claimRating:
            claimScore > 85
              ? "F"
              : claimScore > 50
              ? "L"
              : claimScore > 15
              ? "P"
              : "N",
          verifiedRating:
            vScore > 85 ? "F" : vScore > 50 ? "L" : vScore > 15 ? "P" : "N",
          achievedLevel: vScore > 85 ? q.capabilityLevel : 1,
          targetLevel,
          designScore: Number(l2.designScore ?? q.sampleDesignScore),
          executionScore: Number(l2.executionScore ?? q.sampleExecutionScore),
        };
      });

    const capasSnapshot = capaRows.map((c) => ({
      id: c.id,
      objectiveId: c.objectiveId,
      unitCode: c.unitCode,
      unitName: c.unitName,
      severity: c.severity,
      status: c.status,
    }));

    if (setAsCurrent) {
      await prisma.governanceCampaignCycle.updateMany({
        data: { isCurrent: false },
      });
    }

    if (lockPreviousActive) {
      await prisma.governanceCampaignCycle.updateMany({
        where: { status: "ACTIVE" },
        data: { status: "LOCKED_ARCHIVED", isCurrent: false },
      });
    }

    const id = `cmp-${periodYear}-s${periodSemester}-${Date.now().toString(36)}`;
    const created = await prisma.governanceCampaignCycle.create({
      data: {
        id,
        code,
        name,
        periodYear,
        periodSemester,
        status: "ACTIVE",
        isCurrent: setAsCurrent,
        skepNumber,
        startDate,
        endDate,
        notes,
        snapshotJson: {
          activities: activitiesSnapshot,
          capas: capasSnapshot,
        } as unknown as Prisma.InputJsonValue,
        createdBy: user.email,
        updatedBy: user.email,
      },
    });

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: "CREATE_ASSESSMENT_CAMPAIGN",
      entityType: "GovernanceCampaignCycle",
      entityId: created.code,
      afterState: {
        code: created.code,
        name: created.name,
        periodYear: created.periodYear,
        periodSemester: created.periodSemester,
        lockPreviousActive,
      },
    });

    return NextResponse.json({
      status: "OK",
      campaign: serializeCampaign(created),
    });
  } catch (err) {
    console.error("POST /api/campaigns error:", err);
    return NextResponse.json(
      { error: "CREATE_CAMPAIGN_FAILED", details: String(err) },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const cookieStore = cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const user = await verifySessionToken(token);

  if (!user || !isGovernanceOperator(user.role)) {
    return NextResponse.json(
      {
        error: "FORBIDDEN",
        message: "Hanya operator tata kelola yang berwenang mengubah status atau periode aktif.",
      },
      { status: 403 }
    );
  }

  try {
    const body = await request.json();
    const id = String(body.id || "");
    const targetRow = await prisma.governanceCampaignCycle.findUnique({
      where: { id },
    });
    if (!targetRow) {
      return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }

    const nextStatus: CampaignStatusType | undefined = body.status
      ? (String(body.status) as CampaignStatusType)
      : undefined;
    const activateNow = Boolean(body.setAsCurrent);

    if (activateNow) {
      await prisma.governanceCampaignCycle.updateMany({
        data: { isCurrent: false },
      });
    }

    const updated = await prisma.governanceCampaignCycle.update({
      where: { id },
      data: {
        status: nextStatus ?? targetRow.status,
        isCurrent: activateNow ? true : targetRow.isCurrent,
        updatedBy: user.email,
      },
    });

    await writeAuditLog({
      actorEmail: user.email,
      actorUnit: user.unitCode,
      action: nextStatus === "LOCKED_ARCHIVED" ? "LOCK_CAMPAIGN_PERIOD" : "UPDATE_CAMPAIGN_PERIOD",
      entityType: "GovernanceCampaignCycle",
      entityId: updated.code,
      beforeState: {
        status: targetRow.status,
        isCurrent: targetRow.isCurrent,
      },
      afterState: {
        status: updated.status,
        isCurrent: updated.isCurrent,
      },
    });

    return NextResponse.json({
      status: "OK",
      campaign: serializeCampaign(updated),
    });
  } catch (err) {
    console.error("PATCH /api/campaigns error:", err);
    return NextResponse.json(
      { error: "UPDATE_CAMPAIGN_FAILED", details: String(err) },
      { status: 500 }
    );
  }
}
