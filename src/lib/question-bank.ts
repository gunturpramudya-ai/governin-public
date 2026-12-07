import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import type { CobitDomain } from "@/types/cobit";
import type { ProfileQuestionSpec } from "@/config/org-profile.types";

export interface Cobit40ObjectiveMeta {
  id: string;
  domain: CobitDomain;
  name: string;
  defaultTargetLevel: 1 | 2 | 3 | 4 | 5;
}

export const COBIT_2019_40_OBJECTIVES: Cobit40ObjectiveMeta[] = [
  // EDM (5)
  { id: "EDM01", domain: "EDM", name: "Ensured Governance Framework Setting & Maintenance", defaultTargetLevel: 2 },
  { id: "EDM02", domain: "EDM", name: "Ensured Benefits Delivery", defaultTargetLevel: 2 },
  { id: "EDM03", domain: "EDM", name: "Ensured Risk Optimization", defaultTargetLevel: 2 },
  { id: "EDM04", domain: "EDM", name: "Ensured Resource Optimization", defaultTargetLevel: 2 },
  { id: "EDM05", domain: "EDM", name: "Ensured Stakeholder Engagement", defaultTargetLevel: 2 },
  // APO (14)
  { id: "APO01", domain: "APO", name: "Managed I&T Management Framework", defaultTargetLevel: 2 },
  { id: "APO02", domain: "APO", name: "Managed Strategy", defaultTargetLevel: 2 },
  { id: "APO03", domain: "APO", name: "Managed Enterprise Architecture", defaultTargetLevel: 2 },
  { id: "APO04", domain: "APO", name: "Managed Innovation", defaultTargetLevel: 2 },
  { id: "APO05", domain: "APO", name: "Managed Portfolio", defaultTargetLevel: 2 },
  { id: "APO06", domain: "APO", name: "Managed Budget & Costs", defaultTargetLevel: 2 },
  { id: "APO07", domain: "APO", name: "Managed Human Resources", defaultTargetLevel: 2 },
  { id: "APO08", domain: "APO", name: "Managed Relationships", defaultTargetLevel: 2 },
  { id: "APO09", domain: "APO", name: "Managed Service Agreements", defaultTargetLevel: 2 },
  { id: "APO10", domain: "APO", name: "Managed Vendors", defaultTargetLevel: 2 },
  { id: "APO11", domain: "APO", name: "Managed Quality", defaultTargetLevel: 2 },
  { id: "APO12", domain: "APO", name: "Managed Risk", defaultTargetLevel: 2 },
  { id: "APO13", domain: "APO", name: "Managed Security", defaultTargetLevel: 3 },
  { id: "APO14", domain: "APO", name: "Managed Data", defaultTargetLevel: 3 },
  // BAI (11)
  { id: "BAI01", domain: "BAI", name: "Managed Programs", defaultTargetLevel: 2 },
  { id: "BAI02", domain: "BAI", name: "Managed Requirements Definition", defaultTargetLevel: 2 },
  { id: "BAI03", domain: "BAI", name: "Managed Solutions Identification & Build", defaultTargetLevel: 2 },
  { id: "BAI04", domain: "BAI", name: "Managed Availability & Capacity", defaultTargetLevel: 2 },
  { id: "BAI05", domain: "BAI", name: "Managed Organizational Change", defaultTargetLevel: 2 },
  { id: "BAI06", domain: "BAI", name: "Managed IT Changes", defaultTargetLevel: 2 },
  { id: "BAI07", domain: "BAI", name: "Managed IT Change Acceptance & Transitioning", defaultTargetLevel: 2 },
  { id: "BAI08", domain: "BAI", name: "Managed Knowledge", defaultTargetLevel: 2 },
  { id: "BAI09", domain: "BAI", name: "Managed Assets", defaultTargetLevel: 2 },
  { id: "BAI10", domain: "BAI", name: "Managed Configuration", defaultTargetLevel: 2 },
  { id: "BAI11", domain: "BAI", name: "Managed Projects", defaultTargetLevel: 2 },
  // DSS (6)
  { id: "DSS01", domain: "DSS", name: "Managed Operations", defaultTargetLevel: 2 },
  { id: "DSS02", domain: "DSS", name: "Managed Service Requests & Incidents", defaultTargetLevel: 2 },
  { id: "DSS03", domain: "DSS", name: "Managed Problems", defaultTargetLevel: 2 },
  { id: "DSS04", domain: "DSS", name: "Managed Continuity", defaultTargetLevel: 2 },
  { id: "DSS05", domain: "DSS", name: "Managed Security Services", defaultTargetLevel: 3 },
  { id: "DSS06", domain: "DSS", name: "Managed Business Process Controls", defaultTargetLevel: 3 },
  // MEA (4)
  { id: "MEA01", domain: "MEA", name: "Managed Performance & Conformance Monitoring", defaultTargetLevel: 2 },
  { id: "MEA02", domain: "MEA", name: "Managed System of Internal Control", defaultTargetLevel: 2 },
  { id: "MEA03", domain: "MEA", name: "Managed Compliance with External Requirements", defaultTargetLevel: 3 },
  { id: "MEA04", domain: "MEA", name: "Managed Assurance", defaultTargetLevel: 2 },
];

export interface QuestionBankItem extends ProfileQuestionSpec {
  isCustomAdded: boolean;
}

export function inferDomainFromObjectiveId(objectiveId: string): CobitDomain {
  const upper = objectiveId.trim().toUpperCase();
  if (upper.startsWith("EDM")) return "EDM";
  if (upper.startsWith("APO")) return "APO";
  if (upper.startsWith("BAI")) return "BAI";
  if (upper.startsWith("DSS")) return "DSS";
  if (upper.startsWith("MEA")) return "MEA";
  return "APO";
}

export function sanitizeActivityCode(rawCode: string, objectiveId: string): string {
  const cleaned = rawCode
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9._-]/g, "");
  if (cleaned.length >= 4) return cleaned;
  const suffix = Math.floor(100 + Math.random() * 899);
  return `${objectiveId.toUpperCase()}.01.C${suffix}`;
}

export function normalizeQuestionInput(input: {
  activityId?: string;
  objectiveId: string;
  objectiveName?: string;
  practiceId?: string;
  capabilityLevel?: number;
  targetLevel?: number;
  functionalScopeId: string;
  targetOrgCodes: string[];
  respondentRoleLabel?: string;
  respondentQuote?: string;
  standardText?: string;
  translatedPrompt: string;
  evidenceChecklist?: string;
  evidenceItems?: string[] | string;
  sampleClaimScore?: number;
  sampleDesignScore?: number;
  sampleExecutionScore?: number;
  isCustomAdded?: boolean;
}): QuestionBankItem {
  const objId = input.objectiveId.trim().toUpperCase() || "APO01";
  const domain = inferDomainFromObjectiveId(objId);
  const catalogMeta = COBIT_2019_40_OBJECTIVES.find((o) => o.id === objId);
  const activityId = sanitizeActivityCode(input.activityId || "", objId);

  const rawEvList = Array.isArray(input.evidenceItems)
    ? input.evidenceItems
    : typeof input.evidenceItems === "string"
    ? input.evidenceItems.split(/[\r?\n;]+/) : [];

  const cleanEvItems = rawEvList
    .map((s) => s.trim())
    .filter(Boolean);

  const fallbackChecklist =
    (input.evidenceChecklist || "").trim() ||
    cleanEvItems.join(" & ") ||
    `Dokumen Kebijakan/SOP & Bukti Pelaksanaan ${objId}`;

  const finalEvItems =
    cleanEvItems.length > 0
      ? cleanEvItems
      : [
          `Kebijakan / SOP / Prosedur tertulis terkait ${objId}`,
          `Rekaman / log bukti pelaksanaan aktual di lapangan`,
          `Berita acara / persetujuan peninjauan kepatuhan`,
        ];

  const capLvl = Math.max(
    2,
    Math.min(5, Number(input.capabilityLevel || 2))
  ) as 2 | 3 | 4 | 5;

  const tgtLvl = Math.max(
    1,
    Math.min(5, Number(input.targetLevel || catalogMeta?.defaultTargetLevel || 2))
  ) as 1 | 2 | 3 | 4 | 5;

  const unitCodes = Array.from(
    new Set(
      (input.targetOrgCodes || [])
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean)
    )
  );

  const promptTrimmed = input.translatedPrompt.trim();

  return {
    activityId,
    objectiveId: objId,
    domain,
    objectiveName:
      (input.objectiveName || "").trim() ||
      catalogMeta?.name ||
      `COBIT 2019 Objective ${objId}`,
    practiceId:
      (input.practiceId || "").trim() ||
      `${objId}.01`,
    capabilityLevel: capLvl,
    targetLevel: tgtLvl,
    functionalScopeId:
      input.functionalScopeId.trim() || "FUNC_CORP_GOV_RISK",
    targetOrgCodes: unitCodes.length > 0 ? unitCodes : [ACTIVE_ORG_PROFILE.governanceUnitCode],
    respondentRoleLabel:
      (input.respondentRoleLabel || "").trim() ||
      `Unit Kerja (${(unitCodes.length > 0 ? unitCodes : [ACTIVE_ORG_PROFILE.governanceUnitCode]).join(", ")})`,
    respondentQuote:
      (input.respondentQuote || "").trim() ||
      "Prosedur dan bukti pelaksanaan sedang disiapkan untuk sesi verifikasi wawancara.",
    standardText:
      (input.standardText || "").trim() ||
      `Evaluate and verify governance/management practices for COBIT 2019 objective ${objId}.`,
    translatedPrompt: promptTrimmed,
    evidenceChecklist: fallbackChecklist,
    evidenceItems: finalEvItems,
    sampleClaimScore: Math.max(
      0,
      Math.min(100, Number(input.sampleClaimScore ?? 70))
    ),
    sampleDesignScore: Math.max(
      0,
      Math.min(100, Number(input.sampleDesignScore ?? 45))
    ),
    sampleExecutionScore: Math.max(
      0,
      Math.min(100, Number(input.sampleExecutionScore ?? 35))
    ),
    isCustomAdded: input.isCustomAdded ?? true,
  };
}
