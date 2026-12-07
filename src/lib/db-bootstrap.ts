import { Prisma } from "@prisma/client";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import { prisma } from "@/lib/prisma";
import {
  GUIDED_QUESTIONS_SEED,
  GuidedQuestionSeed,
  INITIAL_CAPA_SEED,
  INITIAL_SKEP_VERSIONS,
} from "@/lib/seed-data";
import { computeVerifiedActivityScore } from "@/lib/cobit-engine";
import { DEFAULT_ENTERPRISE_DESIGN_FACTORS } from "@/lib/design-factors";
import { MultiLevelScoreMap } from "@/types/cobit";

export function buildBaselineMultiLevelScores(
  q: GuidedQuestionSeed
): MultiLevelScoreMap {
  if (q.capabilityLevel === 3) {
    const v3 = computeVerifiedActivityScore(
      q.sampleDesignScore,
      q.sampleExecutionScore
    );
    return {
      2: {
        designScore: 94,
        executionScore: 90,
        checkedEvidenceIdx: [0, 1, 2],
        notes: "Prosedur dasar unit & kepatuhan operasional telah berjalan baku.",
      },
      3: {
        designScore: q.sampleDesignScore,
        executionScore: q.sampleExecutionScore,
        checkedEvidenceIdx: v3 > 80 ? [0, 1, 2] : [0, 1],
        notes: "",
      },
      4: {
        designScore: 68,
        executionScore: 55,
        checkedEvidenceIdx: [0],
        notes: "Pemantauan SLA/ketersediaan aktif, metrik prediktif sedang disempurnakan.",
      },
      5: {
        designScore: 42,
        executionScore: 30,
        checkedEvidenceIdx: [],
        notes: "",
      },
    };
  }

  const v2 = computeVerifiedActivityScore(
    q.sampleDesignScore,
    q.sampleExecutionScore
  );
  return {
    2: {
      designScore: q.sampleDesignScore,
      executionScore: q.sampleExecutionScore,
      checkedEvidenceIdx: v2 > 80 ? [0, 1, 2] : v2 > 50 ? [0, 1] : [0],
      notes: "",
    },
    3: {
      designScore: Math.max(15, Math.round(q.sampleDesignScore * 0.55)),
      executionScore: Math.max(10, Math.round(q.sampleExecutionScore * 0.45)),
      checkedEvidenceIdx: [],
      notes: "",
    },
    4: {
      designScore: 15,
      executionScore: 10,
      checkedEvidenceIdx: [],
      notes: "",
    },
    5: {
      designScore: 5,
      executionScore: 5,
      checkedEvidenceIdx: [],
      notes: "",
    },
  };
}

export async function ensureGovernanceDbSeeded(
  forceRefreshProfile = false
): Promise<void> {
  const existingCharter = await prisma.governanceSkepSnapshot.findUnique({
    where: { id: ACTIVE_ORG_PROFILE.primaryCharterId },
  });

  const profileSwitched = !existingCharter;

  if (forceRefreshProfile || profileSwitched) {
    await prisma.governanceSkepSnapshot.deleteMany({});
    await prisma.governanceCapaTicket.deleteMany({});
    await prisma.governanceActivityState.deleteMany({});
  }

  const count = await prisma.governanceActivityState.count();
  if (count === GUIDED_QUESTIONS_SEED.length && existingCharter) {
    return;
  }

  for (const q of GUIDED_QUESTIONS_SEED) {
    const existing = await prisma.governanceActivityState.findUnique({
      where: { activityId: q.activityId },
    });
    if (!existing) {
      const rationale =
        q.targetLevel >= 3
          ? `Target Prioritas Regulasi Ketat (${ACTIVE_ORG_PROFILE.primaryCharterNumber})`
          : `Target Baseline Tahun Pertama ${ACTIVE_ORG_PROFILE.directorateName} (Managed Level 2)`;

      await prisma.governanceActivityState.create({
        data: {
          activityId: q.activityId,
          objectiveId: q.objectiveId,
          functionalScopeId: q.functionalScopeId,
          targetLevel: q.targetLevel,
          targetRationale: rationale,
          claimScore: q.sampleClaimScore,
          levelScoresJson: buildBaselineMultiLevelScores(
            q
          ) as unknown as Prisma.InputJsonValue,
        },
      });
    }
  }

  const capaCount = await prisma.governanceCapaTicket.count();
  if (capaCount === 0) {
    for (const c of INITIAL_CAPA_SEED) {
      await prisma.governanceCapaTicket.create({
        data: {
          id: c.id,
          objectiveId: c.objectiveId,
          activityId: c.activityId,
          functionalScopeId: c.functionalScopeId,
          unitName: c.unitName,
          unitCode: c.unitCode,
          severity: c.severity,
          finding: c.finding,
          recommendation: c.recommendation,
          picEmail: c.picEmail,
          dueDate: c.dueDate,
          status: c.status,
          waiverReason: c.waiverReason ?? null,
          waiverApprovedBy: c.waiverApprovedBy ?? null,
          caDigitalSigned: Boolean(c.caDigitalSigned),
        },
      });
    }
  }

  const skepCount = await prisma.governanceSkepSnapshot.count();
  if (skepCount === 0) {
    for (let i = 0; i < INITIAL_SKEP_VERSIONS.length; i++) {
      const s = INITIAL_SKEP_VERSIONS[i];
      await prisma.governanceSkepSnapshot.create({
        data: {
          id: s.id,
          skepNumber: s.skepNumber,
          title: s.title,
          effectiveDate: s.effectiveDate,
          status: s.status,
          isActive: i === 0,
          unitsJson: s.units as unknown as Prisma.InputJsonValue,
          updatedBy: ACTIVE_ORG_PROFILE.governanceUnitCode,
        },
      });
    }
  }

  await prisma.designFactorProfile.upsert({
    where: { code: ACTIVE_ORG_PROFILE.designFactorProfileCode },
    update: {},
    create: {
      code: ACTIVE_ORG_PROFILE.designFactorProfileCode,
      name: `${ACTIVE_ORG_PROFILE.orgShortName} (${ACTIVE_ORG_PROFILE.primaryCharterNumber})`,
      factorsJson:
        DEFAULT_ENTERPRISE_DESIGN_FACTORS as unknown as Prisma.InputJsonValue,
      updatedBy: ACTIVE_ORG_PROFILE.governanceUnitCode,
    },
  });
}
