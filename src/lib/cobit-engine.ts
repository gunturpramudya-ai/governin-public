import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import {
  ActivityScoreInput,
  CapaItem,
  LevelSummary,
  NPLFRating,
  ObjectiveCapabilityResult,
  OrgUnitNode,
  AssessorAuthorityInput,
} from "@/types/cobit";

export function mapScoreToNPLF(percentage: number): NPLFRating {
  const clamped = Math.max(0, Math.min(100, percentage));
  if (clamped <= 15) return "N";
  if (clamped <= 50) return "P";
  if (clamped <= 85) return "L";
  return "F";
}

export function getNPLFMeta(rating: NPLFRating): {
  label: string;
  range: string;
  badgeClass: string;
  dotClass: string;
} {
  switch (rating) {
    case "F":
      return {
        label: "Fully Achieved",
        range: ">85% – 100%",
        badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/25",
        dotClass: "bg-emerald-500",
      };
    case "L":
      return {
        label: "Largely Achieved",
        range: ">50% – 85%",
        badgeClass: "bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-600/25",
        dotClass: "bg-blue-500",
      };
    case "P":
      return {
        label: "Partially Achieved",
        range: ">15% – 50%",
        badgeClass: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/25",
        dotClass: "bg-amber-500",
      };
    default:
      return {
        label: "Not Achieved",
        range: "0% – 15%",
        badgeClass: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/25",
        dotClass: "bg-rose-500",
      };
  }
}

export function computeVerifiedActivityScore(
  designExistenceScore: number,
  executionScore: number
): number {
  const d = Math.max(0, Math.min(100, designExistenceScore));
  const e = Math.max(0, Math.min(100, executionScore));
  return Number((0.4 * d + 0.6 * e).toFixed(2));
}

export function deriveCapabilityLevelFromScore(
  score: number,
  activityLevel: 2 | 3 | 4 | 5 = 2
): 0 | 1 | 2 | 3 | 4 | 5 {
  if (score <= 15) return 0;
  if (score <= 85) return (activityLevel - 1) as 1 | 2 | 3 | 4;
  return activityLevel;
}

export function evaluateObjectiveCapability(
  objectiveId: string,
  targetCapabilityLevel: 1 | 2 | 3 | 4 | 5,
  activities: ActivityScoreInput[]
): ObjectiveCapabilityResult {
  const levels: Array<2 | 3 | 4 | 5> = [2, 3, 4, 5];
  const levelBreakdown: LevelSummary[] = [];

  for (const lvl of levels) {
    const items = activities.filter((a) => a.capabilityLevel === lvl);
    if (items.length === 0) continue;

    const totalWeight = items.reduce((acc, cur) => acc + cur.weight, 0) || 1;
    const claimedWeighted = items.reduce(
      (acc, cur) => acc + cur.respondentClaimScore * cur.weight,
      0
    );
    const verifiedWeighted = items.reduce((acc, cur) => {
      const vScore = computeVerifiedActivityScore(
        cur.designExistenceScore,
        cur.executionScore
      );
      return acc + vScore * cur.weight;
    }, 0);

    const claimedPercentage = Number((claimedWeighted / totalWeight).toFixed(2));
    const verifiedPercentage = Number((verifiedWeighted / totalWeight).toFixed(2));

    const claimedRating = mapScoreToNPLF(claimedPercentage);
    const verifiedRating = mapScoreToNPLF(verifiedPercentage);

    levelBreakdown.push({
      level: lvl,
      claimedPercentage,
      verifiedPercentage,
      claimedRating,
      verifiedRating,
      unlockedForNextLevel: verifiedRating === "F",
    });
  }

  const computeAchievedLevel = (mode: "claimed" | "verified"): 0 | 1 | 2 | 3 | 4 | 5 => {
    const lvl2 = levelBreakdown.find((b) => b.level === 2);
    if (!lvl2) {
      const lvl3Only = levelBreakdown.find((b) => b.level === 3);
      if (!lvl3Only) return 0;
      const pct = mode === "claimed" ? lvl3Only.claimedPercentage : lvl3Only.verifiedPercentage;
      return pct > 85 ? 3 : pct > 15 ? 2 : 0;
    }

    const lvl2Score = mode === "claimed" ? lvl2.claimedPercentage : lvl2.verifiedPercentage;
    if (lvl2Score <= 15) return 0;
    if (lvl2Score <= 85) return 1;

    let achieved: 0 | 1 | 2 | 3 | 4 | 5 = 2;
    for (const nextLvl of [3, 4, 5] as const) {
      const summary = levelBreakdown.find((b) => b.level === nextLvl);
      if (!summary) break;
      const pct = mode === "claimed" ? summary.claimedPercentage : summary.verifiedPercentage;
      if (pct > 85) {
        achieved = nextLvl;
      } else {
        break;
      }
    }
    return achieved;
  };

  const claimedCapabilityLevel = computeAchievedLevel("claimed");
  const verifiedCapabilityLevel = computeAchievedLevel("verified");

  return {
    objectiveId,
    claimedCapabilityLevel,
    verifiedCapabilityLevel,
    targetCapabilityLevel,
    optimismGap: claimedCapabilityLevel - verifiedCapabilityLevel,
    levelBreakdown,
    requiresCapa: verifiedCapabilityLevel < targetCapabilityLevel,
  };
}

/**
 * Validasi Wewenang Operator Tata Kelola:
 * Di lingkungan Direktorat Digital Business PT Nusantara Digital Tbk, tanggung jawab penuh evaluasi,
 * verifikasi bukti wawancara COBIT 2019, dan penutupan CAPA dipegang oleh
 * IT Governance, Risk & Policy Department (GRC) (GRC / GOV_POLICY_ADMIN).
 * Quality Assurance Department murni berperan sebagai responden teknis pengujian solusi (1st Line).
 */
export function validateAssessorAuthority(input: AssessorAuthorityInput): {
  valid: boolean;
  reason?: string;
} {
  const isAuthorized =
    input.assessorOrgCode === ACTIVE_ORG_PROFILE.governanceUnitCode ||
    input.assessorRole === "GOV_POLICY_ADMIN";

  if (!isAuthorized) {
    return {
      valid: false,
      reason:
        `Akses Ditolak: Wewenang penetapan skor verifikasi tata kelola dan penutupan CAPA hanya dimiliki oleh [${ACTIVE_ORG_PROFILE.governanceUnitCode}] ${ACTIVE_ORG_PROFILE.governanceUnitName}.`,
    };
  }
  return { valid: true };
}

/**
 * Mesin Resolusi Mandat Fungsional (Anti-Rusak Saat Re-Organisasi / Ganti SKEP):
 * Mencari unit organisasi mana saja pada versi SKEP aktif yang memegang `functionalScopeId`.
 * Utamakan level operasional (DEPARTMENT / AGILE_TRIBE / ADVISORY_GROUP) dibanding DIVISION induk.
 */
export function resolveUnitsByFunctionalScope(
  functionalScopeId: string,
  units: OrgUnitNode[]
): OrgUnitNode[] {
  const direct = units.filter((u) =>
    u.functionalScopeIds.includes(functionalScopeId)
  );
  const operational = direct.filter(
    (u) =>
      u.unitType === "DEPARTMENT" ||
      u.unitType === "AGILE_TRIBE" ||
      u.unitType === "ADVISORY_GROUP" ||
      u.unitType === "DIRECTORATE"
  );
  return operational.length > 0 ? operational : direct;
}

/**
 * Otomatis mengalihkan kepemilikan tiket CAPA ke unit baru berdasarkan `functionalScopeId`
 * ketika terjadi perubahan SKEP Struktur Organisasi (Split, Merge, Rename, atau Pindah Divisi).
 */
export function resolveCapaOwnerForSkep(
  capa: CapaItem,
  activeUnits: OrgUnitNode[]
): { resolvedUnitName: string; resolvedUnitCode: string; wasRemapped: boolean } {
  const holders = resolveUnitsByFunctionalScope(
    capa.functionalScopeId,
    activeUnits
  );
  if (holders.length === 0) {
    return {
      resolvedUnitName: capa.unitName,
      resolvedUnitCode: capa.unitCode,
      wasRemapped: false,
    };
  }
  const primary = holders[0];
  const joinedNames = holders.map((h) => h.shortName).join(" & ");
  return {
    resolvedUnitName: joinedNames,
    resolvedUnitCode: primary.code,
    wasRemapped: primary.code !== capa.unitCode,
  };
}
