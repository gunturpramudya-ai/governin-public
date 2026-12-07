import type { CapaItem, CobitDomain, DesignFactorsInput, FunctionalScopeItem, OrgUnitNode } from "@/types/cobit";

export type ProfileAccessRole = "GOV_POLICY_ADMIN" | "ARCH_GATEKEEPER" | "EXECUTIVE_DIRECTOR" | "DIVISION_HEAD" | "SME_ADVISOR" | "DEPT_RESPONDENT";

export interface ProfileAccountSpec {
  email: string;
  passwordPlain: string;
  fullName: string;
  jobTitle: string;
  unitCode: string;
  unitName: string;
  divisionGroup: string;
  role: ProfileAccessRole;
  threeLinesLabel: string;
}

export interface ProfileQuestionSpec {
  activityId: string;
  objectiveId: string;
  domain: CobitDomain;
  objectiveName: string;
  practiceId: string;
  capabilityLevel: 2 | 3 | 4 | 5;
  targetLevel: 1 | 2 | 3 | 4 | 5;
  functionalScopeId: string;
  targetOrgCodes: string[];
  respondentRoleLabel: string;
  respondentQuote: string;
  standardText: string;
  translatedPrompt: string;
  evidenceChecklist: string;
  evidenceItems: string[];
  sampleClaimScore: number;
  sampleDesignScore: number;
  sampleExecutionScore: number;
}

export interface OrganizationProfileSpec {
  profileId: string;
  isCustomLocalProfile: boolean;
  editionBadge: string;
  orgLegalName: string;
  orgShortName: string;
  directorateName: string;
  sidebarSubtitle: string;
  emailDomain: string;
  defaultSharedPassword: string;
  directorateUnitCode: string;
  governanceUnitCode: string;
  governanceUnitName: string;
  architectureUnitCode: string;
  pkiUnitCode: string;
  pkiBadgeLabel: string;
  pkiSealAuthorityLabel: string;
  qaUnitCode: string;
  sampleOpsUnitCode: string;
  defaultDivisionCode: string;
  primaryCharterId: string;
  primaryCharterNumber: string;
  primaryCharterTitle: string;
  primaryCharterDate: string;
  primaryCharterDateLabel: string;
  primaryCharterReferenceNote: string;
  designFactorProfileCode: string;
  loginDivisionFilters: Array<{ key: string; label: string }>;
  workbenchDivisionTabs: Array<{ key: string; label: string; rootDivisionCode?: string }>;
  surveyPersonaGroups: Array<{ label: string; codes: string[] }>;
  designFactorsMeta: {
    df1GrowthLabel: string;
    df1InnovLabel: string;
    df3ComplianceLabel: string;
    df3CyberLabel: string;
    df9AgileLabel: string;
  };
  defaultDesignFactors: DesignFactorsInput;
  designFactorPresets: Record<string, { label: string; description: string; values: DesignFactorsInput }>;
  functionalScopes: FunctionalScopeItem[];
  units: OrgUnitNode[];
  accounts: ProfileAccountSpec[];
  guidedQuestions: ProfileQuestionSpec[];
  initialCapas: CapaItem[];
}
