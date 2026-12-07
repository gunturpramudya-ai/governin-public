export type NPLFRating = "N" | "P" | "L" | "F";

export type CobitDomain = "EDM" | "APO" | "BAI" | "DSS" | "MEA";

export type TargetCapabilityLevel = 1 | 2 | 3 | 4 | 5;
export type AchievedCapabilityLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type EvaluableLevel = 2 | 3 | 4 | 5;

export type CapaStatusType =
  | "OPEN"
  | "IN_PROGRESS"
  | "EVIDENCE_UPLOADED"
  | "VERIFIED_CLOSED"
  | "RISK_WAIVED";

export type UnitType =
  | "DIRECTORATE"
  | "ADVISORY_GROUP"
  | "DIVISION"
  | "AGILE_TRIBE"
  | "DEPARTMENT";

export type ThreeLinesRoleType =
  | "GOVERNING_BODY"
  | "INDEPENDENT_ADVISOR"
  | "FIRST_LINE"
  | "SECOND_LINE_OPERATOR"
  | "SECOND_LINE_VERIFIER";

export interface FunctionalScopeItem {
  id: string;
  name: string;
  description: string;
  cobitObjectives: string[];
}

export interface OrgUnitNode {
  code: string;
  name: string;
  shortName: string;
  unitType: UnitType;
  threeLinesRole: ThreeLinesRoleType;
  parentCode: string | null;
  skepLampiranRef: string;
  tupoksiSectionCode?: string;
  tupoksiItems: string[];
  riskHighlight: string;
  functionalScopeIds: string[];
  defaultAccountEmail: string;
  lineageNote?: string;
}

export interface OrgStructureVersionSpec {
  id: string;
  skepNumber: string;
  title: string;
  effectiveDate: string;
  status: "ACTIVE" | "DRAFT_SIMULATION" | "ARCHIVED";
  units: OrgUnitNode[];
}

export interface LevelDimensionState {
  designScore: number;        // 0..100 (Bobot 40%)
  executionScore: number;     // 0..100 (Bobot 60%)
  checkedEvidenceIdx: number[];
  notes: string;
}

export type MultiLevelScoreMap = Record<EvaluableLevel, LevelDimensionState>;

export interface ActivityScoreInput {
  activityId: string;
  capabilityLevel: EvaluableLevel;
  weight: number;
  respondentClaimScore: number;
  designExistenceScore: number;
  executionScore: number;
}

export interface LevelSummary {
  level: EvaluableLevel;
  claimedPercentage: number;
  verifiedPercentage: number;
  claimedRating: NPLFRating;
  verifiedRating: NPLFRating;
  unlockedForNextLevel: boolean;
}

export interface ObjectiveCapabilityResult {
  objectiveId: string;
  claimedCapabilityLevel: AchievedCapabilityLevel;
  verifiedCapabilityLevel: AchievedCapabilityLevel;
  targetCapabilityLevel: TargetCapabilityLevel;
  optimismGap: number;
  levelBreakdown: LevelSummary[];
  requiresCapa: boolean;
}

export interface AssessorAuthorityInput {
  assessorOrgCode: string;
  assessorRole?: string;
}

export interface CapaItem {
  id: string;
  objectiveId: string;
  activityId: string;
  functionalScopeId: string;
  unitName: string;
  unitCode: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  finding: string;
  recommendation: string;
  picEmail: string;
  dueDate: string;
  status: CapaStatusType;
  waiverReason?: string;
  waiverApprovedBy?: string;
  caDigitalSigned?: boolean;
}

/**
 * Parameter Kuesioner COBIT 2019 Design Factors (DF1 - DF9)
 * untuk menghitung Skor Kepentingan Relatif (-100 s.d. +100) & Rekomendasi Target Direktorat (Level 1–5)
 */
export interface DesignFactorsInput {
  // DF1: Enterprise Strategy (1..5)
  df1GrowthAcquisition: number;
  df1InnovationDifferentiation: number;
  df1CostLeadership: number;
  df1ClientServiceStability: number;
  // DF3: Risk Profile (1..5)
  df3InvestmentPortfolioRisk: number;
  df3ProgramDeliveryRisk: number;
  df3VendorAllianceRisk: number;
  df3RegulatoryDataComplianceRisk: number;
  df3CyberSecInfrastructureRisk: number;
  // DF5: Threat Landscape (0..100% High Threat)
  df5HighThreatPct: number;
  // DF6: Compliance Requirements (0..100% High Compliance)
  df6HighCompliancePct: number;
  // DF7: Role of IT (1..5 Strategic Business Driver)
  df7StrategicItRole: number;
  // DF8: Sourcing Model (1..5 Outsourcing / Cloud / Partner Intensity)
  df8OutsourcingAllianceIntensity: number;
  // DF9: IT Implementation Methods (1..5 Agile / DevOps Intensity)
  df9AgileDevopsAdoption: number;
}

export interface ObjectiveTargetRecommendation {
  objectiveId: string;
  domain: CobitDomain;
  objectiveName: string;
  unitCodes: string[];
  relativeImportance: number; // -100 .. +100
  recommendedStrategicTarget: TargetCapabilityLevel; // 1..5 sesuai ambang ISACA COBIT 2019
  recommendedInterimTarget: TargetCapabilityLevel;   // 1..3 target bertahap tahun pertama
  primaryDrivers: string[];
}
