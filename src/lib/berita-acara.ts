import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
export interface BeritaAcaraObjectiveItem {
  objectiveId: string;
  activityId: string;
  domain: string;
  objectiveName: string;
  claimScore: number;
  verifiedScore: number;
  verifiedRating: string;
  achievedLevel: number;
  targetLevel: number;
  level2Pct: number;
  level3Pct: number;
  level4Pct: number;
  level5Pct: number;
  checkedEvidences: string[];
  interviewNotes: string;
}

export interface BeritaAcaraCapaSnapshot {
  id: string;
  objectiveId: string;
  severity: string;
  finding: string;
  recommendation: string;
  dueDate: string;
  status: string;
}

export interface OfficialBeritaAcaraRecord {
  id: string;
  baNumber: string;
  skepNumber: string;
  unitCode: string;
  unitName: string;
  assessorName: string;
  assessorEmail: string;
  respondentPicName: string;
  respondentPicTitle: string;
  interviewDate: string;
  summaryNotes?: string | null;
  avgClaimScore: number;
  avgVerifiedScore: number;
  snapshotJson: {
    objectives: BeritaAcaraObjectiveItem[];
    capas: BeritaAcaraCapaSnapshot[];
  };
  integritySha256: string;
  tteSignedByGpo: boolean;
  tteSignedByUnit: boolean;
  unitSignedByEmail?: string | null;
  unitSignedAt?: string | null;
  signedAt: string;
}

const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
];

export function formatOfficialBaNumber(
  sequenceNum: number,
  unitCode: string,
  isoDate: string
): string {
  const parsed = new Date(isoDate);
  const year = Number.isNaN(parsed.getTime()) ? 2026 : parsed.getFullYear();
  const monthIdx = Number.isNaN(parsed.getTime()) ? 11 : parsed.getMonth();
  const romanMonth = ROMAN_MONTHS[monthIdx] ?? "XII";
  const seq = String(Math.max(1, sequenceNum)).padStart(3, "0");
  return `BA-GRC/${seq}/${ACTIVE_ORG_PROFILE.governanceUnitCode}-${unitCode.toUpperCase()}/${romanMonth}/${year}`;
}

export async function computeBeritaAcaraSha256(payload: {
  baNumber: string;
  skepNumber: string;
  unitCode: string;
  assessorEmail: string;
  interviewDate: string;
  avgClaimScore: number;
  avgVerifiedScore: number;
  objectives: BeritaAcaraObjectiveItem[];
}): Promise<string> {
  const canonical = JSON.stringify({
    baNumber: payload.baNumber,
    skepNumber: payload.skepNumber,
    unitCode: payload.unitCode,
    assessorEmail: payload.assessorEmail,
    interviewDate: payload.interviewDate,
    avgClaimScore: payload.avgClaimScore,
    avgVerifiedScore: payload.avgVerifiedScore,
    scores: payload.objectives.map((o) => ({
      a: o.activityId,
      c: o.claimScore,
      v: o.verifiedScore,
      l: o.achievedLevel,
      t: o.targetLevel,
    })),
  });

  const bytes = new TextEncoder().encode(canonical);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
