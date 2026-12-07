import type {
  AchievedCapabilityLevel,
  CapaItem,
  CobitDomain,
  NPLFRating,
  TargetCapabilityLevel,
} from "@/types/cobit";

export type CampaignStatusType = "DRAFT" | "ACTIVE" | "LOCKED_ARCHIVED";

export interface CampaignActivitySnapshot {
  activityId: string;
  objectiveId: string;
  domain: CobitDomain;
  objectiveName: string;
  unitCodes: string[];
  unitLabel: string;
  claimScore: number;
  verifiedScore: number;
  claimRating: NPLFRating;
  verifiedRating: NPLFRating;
  achievedLevel: AchievedCapabilityLevel;
  targetLevel: TargetCapabilityLevel;
  designScore: number;
  executionScore: number;
}

export interface CampaignCapaSnapshot {
  id: string;
  objectiveId: string;
  unitCode: string;
  unitName: string;
  severity: string;
  status: string;
}

export interface CampaignCycleRecord {
  id: string;
  code: string;
  name: string;
  periodYear: number;
  periodSemester: 1 | 2;
  status: CampaignStatusType;
  isCurrent: boolean;
  skepNumber: string;
  startDate: string;
  endDate: string;
  notes?: string;
  snapshot: {
    activities: CampaignActivitySnapshot[];
    capas: CampaignCapaSnapshot[];
  };
  createdBy?: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface CampaignComparisonRow {
  activityId: string;
  objectiveId: string;
  domain: CobitDomain;
  objectiveName: string;
  unitLabel: string;
  prevClaimScore: number;
  currClaimScore: number;
  prevVerifiedScore: number;
  currVerifiedScore: number;
  verifiedDelta: number;
  prevLevel: AchievedCapabilityLevel;
  currLevel: AchievedCapabilityLevel;
  levelDelta: number;
  targetLevel: TargetCapabilityLevel;
  targetMet: boolean;
}

export function formatSemesterLabel(year: number, semester: 1 | 2): string {
  return `Semester ${semester === 1 ? "I" : "II"}-${year}`;
}

export function generateCampaignCode(year: number, semester: 1 | 2): string {
  return `CMP-${year}-S${semester}`;
}

export function canMutateInCampaign(status: CampaignStatusType): boolean {
  return status === "ACTIVE" || status === "DRAFT";
}

export function summarizeCampaignMetrics(
  snapshot: CampaignCycleRecord["snapshot"]
): {
  objectiveCount: number;
  avgClaim: number;
  avgVerified: number;
  avgLevel: number;
  targetMetCount: number;
  openCapaCount: number;
} {
  const acts = snapshot?.activities ?? [];
  const capas = snapshot?.capas ?? [];
  const count = acts.length || 1;

  const avgClaim = Number(
    (acts.reduce((s, a) => s + a.claimScore, 0) / count).toFixed(1)
  );
  const avgVerified = Number(
    (acts.reduce((s, a) => s + a.verifiedScore, 0) / count).toFixed(1)
  );
  const avgLevel = Number(
    (acts.reduce((s, a) => s + a.achievedLevel, 0) / count).toFixed(2)
  );
  const targetMetCount = acts.filter(
    (a) => a.achievedLevel >= a.targetLevel
  ).length;
  const openCapaCount = capas.filter(
    (c) => c.status !== "VERIFIED_CLOSED"
  ).length;

  return {
    objectiveCount: acts.length,
    avgClaim,
    avgVerified,
    avgLevel,
    targetMetCount,
    openCapaCount,
  };
}

/**
 * Menghitung perbandingan antar-periode (misalnya Semester II-2026 baseline vs Semester I-2027)
 * per objektif COBIT 2019 beserta selisih skor verifikasi dan kenaikan Capability Level (0–5).
 */
export function compareCampaignSnapshots(
  previousCampaign: CampaignCycleRecord | null,
  currentCampaign: CampaignCycleRecord
): CampaignComparisonRow[] {
  const prevMap = new Map<string, CampaignActivitySnapshot>(
    (previousCampaign?.snapshot.activities ?? []).map((a) => [a.activityId, a])
  );

  return (currentCampaign.snapshot.activities ?? []).map((curr) => {
    const prev = prevMap.get(curr.activityId);
    const prevClaim = prev ? prev.claimScore : curr.claimScore;
    const prevVer = prev ? prev.verifiedScore : curr.verifiedScore;
    const prevLvl = prev ? prev.achievedLevel : curr.achievedLevel;

    return {
      activityId: curr.activityId,
      objectiveId: curr.objectiveId,
      domain: curr.domain,
      objectiveName: curr.objectiveName,
      unitLabel: curr.unitLabel,
      prevClaimScore: prevClaim,
      currClaimScore: curr.claimScore,
      prevVerifiedScore: prevVer,
      currVerifiedScore: curr.verifiedScore,
      verifiedDelta: Number((curr.verifiedScore - prevVer).toFixed(1)),
      prevLevel: prevLvl,
      currLevel: curr.achievedLevel,
      levelDelta: curr.achievedLevel - prevLvl,
      targetLevel: curr.targetLevel,
      targetMet: curr.achievedLevel >= curr.targetLevel,
    };
  });
}

export function buildBaselineAndCurrentSeedCampaigns(params: {
  skepNumber: string;
  currentActivities: CampaignActivitySnapshot[];
  currentCapas: CapaItem[];
}): CampaignCycleRecord[] {
  const { skepNumber, currentActivities, currentCapas } = params;

  // Semester II-2026: Baseline awal (kondisi kematangan awal saat inisiasi)
  const baselineActivities: CampaignActivitySnapshot[] = currentActivities.map(
    (a) => {
      const baseVer = Math.max(
        10,
        Number((a.verifiedScore - 11.5).toFixed(1))
      );
      const baseClaim = Math.max(
        15,
        Number((a.claimScore - 5.0).toFixed(1))
      );
      const baseLvl: AchievedCapabilityLevel =
        baseVer > 85 ? 3 : baseVer > 50 ? 1 : baseVer > 15 ? 1 : 0;

      return {
        ...a,
        claimScore: baseClaim,
        verifiedScore: baseVer,
        claimRating:
          baseClaim > 85 ? "F" : baseClaim > 50 ? "L" : baseClaim > 15 ? "P" : "N",
        verifiedRating:
          baseVer > 85 ? "F" : baseVer > 50 ? "L" : baseVer > 15 ? "P" : "N",
        achievedLevel: baseLvl,
        designScore: Math.max(10, Math.round(a.designScore - 12)),
        executionScore: Math.max(10, Math.round(a.executionScore - 11)),
      };
    }
  );

  const baselineCampaign: CampaignCycleRecord = {
    id: "cmp-2026-s2-baseline",
    code: "CMP-2026-S2",
    name: "Baseline Asesmen COBIT 2019 — Semester II-2026",
    periodYear: 2026,
    periodSemester: 2,
    status: "LOCKED_ARCHIVED",
    isCurrent: false,
    skepNumber,
    startDate: "2026-08-12",
    endDate: "2026-12-31",
    notes:
      "Periode baseline awal yang dikunci (read-only) sebagai acuan perbandingan kenaikan kapabilitas semester berikutnya.",
    snapshot: {
      activities: baselineActivities,
      capas: currentCapas.map((c) => ({
        id: c.id,
        objectiveId: c.objectiveId,
        unitCode: c.unitCode,
        unitName: c.unitName,
        severity: c.severity,
        status: c.status,
      })),
    },
    createdBy: "system-seed",
    updatedBy: "system-seed",
    updatedAt: "2026-12-07T00:00:00.000Z",
  };

  const activeCampaign: CampaignCycleRecord = {
    id: "cmp-2027-s1-active",
    code: "CMP-2027-S1",
    name: "Evaluasi Kapabilitas & Kepatuhan — Semester I-2027",
    periodYear: 2027,
    periodSemester: 1,
    status: "ACTIVE",
    isCurrent: true,
    skepNumber,
    startDate: "2027-01-04",
    endDate: "2027-06-30",
    notes:
      "Periode asesmen aktif untuk evaluasi verifikasi bukti lapangan, remediasi CAPA, dan kenaikan level kapabilitas.",
    snapshot: {
      activities: currentActivities,
      capas: currentCapas.map((c) => ({
        id: c.id,
        objectiveId: c.objectiveId,
        unitCode: c.unitCode,
        unitName: c.unitName,
        severity: c.severity,
        status: c.status,
      })),
    },
    createdBy: "system-seed",
    updatedBy: "system-seed",
    updatedAt: "2026-12-07T00:00:00.000Z",
  };

  return [baselineCampaign, activeCampaign];
}
