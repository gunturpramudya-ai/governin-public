import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import type { ProfileQuestionSpec } from "@/config/org-profile.types";
import type {
  CapaItem,
  FunctionalScopeItem,
  OrgStructureVersionSpec,
  OrgUnitNode,
} from "@/types/cobit";

export type GuidedQuestionSeed = ProfileQuestionSpec;

export const FUNCTIONAL_SCOPES_SEED: FunctionalScopeItem[] =
  ACTIVE_ORG_PROFILE.functionalScopes;

export const ENTERPRISE_CHARTER_UNITS: OrgUnitNode[] = ACTIVE_ORG_PROFILE.units;
export const ORG_UNITS_SEED: OrgUnitNode[] = ACTIVE_ORG_PROFILE.units;

export const INITIAL_SKEP_VERSIONS: OrgStructureVersionSpec[] = [
  {
    id: ACTIVE_ORG_PROFILE.primaryCharterId,
    skepNumber: ACTIVE_ORG_PROFILE.primaryCharterNumber,
    title: ACTIVE_ORG_PROFILE.primaryCharterTitle,
    effectiveDate: ACTIVE_ORG_PROFILE.primaryCharterDate,
    status: "ACTIVE",
    units: ACTIVE_ORG_PROFILE.units,
  },
];

export const GUIDED_QUESTIONS_SEED: GuidedQuestionSeed[] =
  ACTIVE_ORG_PROFILE.guidedQuestions;

export const INITIAL_CAPA_SEED: CapaItem[] = ACTIVE_ORG_PROFILE.initialCapas;
