import { describe, expect, it } from "vitest";
import {
  COBIT_CAPABILITY_LEVELS,
  computeDesignFactorRecommendations,
  DEFAULT_ENTERPRISE_DESIGN_FACTORS,
  DESIGN_FACTOR_PRESETS,
  getLevelEvaluationRubric,
} from "../design-factors";
import { evaluateObjectiveCapability } from "../cobit-engine";

describe("COBIT 2019 Design Factors Calculator & Full Level 0–5 Capability Engine", () => {
  it("defines all 6 official COBIT 2019 capability levels (Level 0 through Level 5)", () => {
    expect(COBIT_CAPABILITY_LEVELS.map((l) => l.level)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("computes Relative Importance (-100..+100) and recommends higher targets for high-compliance PKI/Data objectives", () => {
    const sampleCatalog = [
      {
        objectiveId: "MEA03",
        domain: "MEA" as const,
        objectiveName: "Managed Compliance with External Requirements",
        unitCodes: ["PKI"],
      },
      {
        objectiveId: "APO14",
        domain: "APO" as const,
        objectiveName: "Managed Data",
        unitCodes: ["GRC"],
      },
      {
        objectiveId: "APO06",
        domain: "APO" as const,
        objectiveName: "Managed Budget & Costs",
        unitCodes: ["PRT"],
      },
    ];

    const recs = computeDesignFactorRecommendations(
      DEFAULT_ENTERPRISE_DESIGN_FACTORS,
      sampleCatalog
    );
    const mea03 = recs.find((r) => r.objectiveId === "MEA03")!;
    const apo06 = recs.find((r) => r.objectiveId === "APO06")!;

    expect(mea03.relativeImportance).toBeGreaterThanOrEqual(70);
    expect(mea03.recommendedStrategicTarget).toBeGreaterThanOrEqual(4);
    expect(mea03.relativeImportance).toBeGreaterThan(apo06.relativeImportance);

    const conservativeRecs = computeDesignFactorRecommendations(
      DESIGN_FACTOR_PRESETS.FOUNDATION_STABILIZATION.values,
      sampleCatalog
    );
    const conservativeMea = conservativeRecs.find((r) => r.objectiveId === "MEA03")!;
    expect(conservativeMea.recommendedStrategicTarget).toBeLessThanOrEqual(
      mea03.recommendedStrategicTarget
    );
  });

  it("evaluates full Sequential Gate progression from Level 0 up to Level 5 (Optimizing)", () => {
    const level5Result = evaluateObjectiveCapability("MEA03", 5, [
      {
        activityId: "MEA03.L2",
        capabilityLevel: 2,
        weight: 1,
        respondentClaimScore: 92,
        designExistenceScore: 95,
        executionScore: 90,
      },
      {
        activityId: "MEA03.L3",
        capabilityLevel: 3,
        weight: 1,
        respondentClaimScore: 90,
        designExistenceScore: 92,
        executionScore: 90,
      },
      {
        activityId: "MEA03.L4",
        capabilityLevel: 4,
        weight: 1,
        respondentClaimScore: 88,
        designExistenceScore: 90,
        executionScore: 88,
      },
      {
        activityId: "MEA03.L5",
        capabilityLevel: 5,
        weight: 1,
        respondentClaimScore: 88,
        designExistenceScore: 90,
        executionScore: 87,
      },
    ]);

    expect(level5Result.verifiedCapabilityLevel).toBe(5);
    expect(level5Result.requiresCapa).toBe(false);

    for (const lvl of [2, 3, 4, 5] as const) {
      const rubric = getLevelEvaluationRubric({
        evalLevel: lvl,
        objectiveId: "DSS05",
        objectiveName: "Managed Security Services",
        unitCodeLabel: "SEC",
        basePrompt: "Pertanyaan dasar Level 2",
        baseStandardText: "Standard Level 2",
        baseEvidenceItems: ["Bukti 1", "Bukti 2"],
      });
      expect(rubric.evidenceItems.length).toBeGreaterThanOrEqual(2);
      expect(rubric.levelTitle).toContain(`Level ${lvl}`);
    }
  });
});
