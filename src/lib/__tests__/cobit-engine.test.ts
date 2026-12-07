import { describe, expect, it } from "vitest";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import {
  computeVerifiedActivityScore,
  evaluateObjectiveCapability,
  mapScoreToNPLF,
  resolveCapaOwnerForSkep,
  validateAssessorAuthority,
} from "../cobit-engine";
import { CapaItem, OrgUnitNode } from "@/types/cobit";

describe("COBIT 2019 Scoring, Dynamic Governance Authority & Re-Org Continuity Engine", () => {
  it("maps ISO/IEC 330xx N-P-L-F boundaries accurately", () => {
    expect(mapScoreToNPLF(0)).toBe("N");
    expect(mapScoreToNPLF(15)).toBe("N");
    expect(mapScoreToNPLF(15.1)).toBe("P");
    expect(mapScoreToNPLF(50)).toBe("P");
    expect(mapScoreToNPLF(50.5)).toBe("L");
    expect(mapScoreToNPLF(85)).toBe("L");
    expect(mapScoreToNPLF(85.1)).toBe("F");
    expect(mapScoreToNPLF(100)).toBe("F");
  });

  it("enforces Sequential Gate Rule when Level 2 is Largely Achieved (L)", () => {
    const result = evaluateObjectiveCapability("BAI06", 2, [
      {
        activityId: "BAI06.01.A1",
        capabilityLevel: 2,
        weight: 1,
        respondentClaimScore: 95,
        designExistenceScore: 50,
        executionScore: 70,
      },
      {
        activityId: "BAI06.02.A1",
        capabilityLevel: 3,
        weight: 1,
        respondentClaimScore: 90,
        designExistenceScore: 90,
        executionScore: 90,
      },
    ]);

    expect(result.claimedCapabilityLevel).toBe(3);
    expect(result.verifiedCapabilityLevel).toBe(1);
    expect(result.requiresCapa).toBe(true);
  });

  it("unlocks Capability Level 2 and 3 sequentially when both exceed 85%", () => {
    expect(computeVerifiedActivityScore(90, 90)).toBe(90);
    const result = evaluateObjectiveCapability("MEA03", 3, [
      {
        activityId: "MEA03.01.A1",
        capabilityLevel: 2,
        weight: 1,
        respondentClaimScore: 90,
        designExistenceScore: 90,
        executionScore: 90,
      },
      {
        activityId: "MEA03.02.A1",
        capabilityLevel: 3,
        weight: 1,
        respondentClaimScore: 88,
        designExistenceScore: 90,
        executionScore: 88,
      },
    ]);
    expect(result.verifiedCapabilityLevel).toBe(3);
  });

  it("grants full verification authority solely to active profile governanceUnitCode", () => {
    const govAllowed = validateAssessorAuthority({
      assessorOrgCode: ACTIVE_ORG_PROFILE.governanceUnitCode,
      assessorRole: "GOV_POLICY_ADMIN",
    });
    expect(govAllowed.valid).toBe(true);

    const qaBlocked = validateAssessorAuthority({
      assessorOrgCode: ACTIVE_ORG_PROFILE.qaUnitCode,
      assessorRole: "DEPT_RESPONDENT",
    });
    expect(qaBlocked.valid).toBe(false);
  });

  it("automatically re-routes open CAPA tickets when a new org charter splits operations", () => {
    const legacyCapa: CapaItem = {
      id: "CAPA-2026-04",
      objectiveId: "DSS05",
      activityId: "DSS05.04.A1",
      functionalScopeId: "FUNC_INFRA_SEC_SOC",
      unitName: "Operations & Security",
      unitCode: ACTIVE_ORG_PROFILE.sampleOpsUnitCode,
      severity: "HIGH",
      finding: "User Access Review kuartalan belum terdokumentasi.",
      recommendation: "Lakukan UAR tiap 3 bulan.",
      picEmail: `sec@${ACTIVE_ORG_PROFILE.emailDomain}`,
      dueDate: "2027-01-31",
      status: "OPEN",
    };

    const newCharterUnits: OrgUnitNode[] = [
      {
        code: "CSO",
        name: "Cyber Security & SOC Department",
        shortName: "Cyber Security & SOC Dept",
        unitType: "DEPARTMENT",
        threeLinesRole: "FIRST_LINE",
        parentCode: ACTIVE_ORG_PROFILE.defaultDivisionCode,
        skepLampiranRef: "Charter v2",
        tupoksiItems: ["Mengelola SOC dan Sistem Manajemen ISO 27001."],
        riskHighlight: "Pengelolaan keamanan siber operasional",
        functionalScopeIds: ["FUNC_INFRA_SEC_SOC"],
        defaultAccountEmail: `cso@${ACTIVE_ORG_PROFILE.emailDomain}`,
      },
    ];

    const resolved = resolveCapaOwnerForSkep(legacyCapa, newCharterUnits);
    expect(resolved.wasRemapped).toBe(true);
    expect(resolved.resolvedUnitCode).toBe("CSO");
  });
});
