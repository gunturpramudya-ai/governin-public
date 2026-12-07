import { describe, expect, it } from "vitest";
import {
  buildBaselineAndCurrentSeedCampaigns,
  canMutateInCampaign,
  compareCampaignSnapshots,
  formatSemesterLabel,
  generateCampaignCode,
  summarizeCampaignMetrics,
} from "../campaign-manager";
import { INITIAL_CAPA_SEED } from "../seed-data";

describe("Multi-Campaign Semester Management & Period-over-Period Trend Engine", () => {
  it("formats semester labels and generates canonical campaign codes", () => {
    expect(formatSemesterLabel(2026, 2)).toBe("Semester II-2026");
    expect(formatSemesterLabel(2027, 1)).toBe("Semester I-2027");
    expect(generateCampaignCode(2027, 1)).toBe("CMP-2027-S1");
    expect(generateCampaignCode(2027, 2)).toBe("CMP-2027-S2");
  });

  it("enforces read-only lock on LOCKED_ARCHIVED campaigns while permitting ACTIVE & DRAFT", () => {
    expect(canMutateInCampaign("ACTIVE")).toBe(true);
    expect(canMutateInCampaign("DRAFT")).toBe(true);
    expect(canMutateInCampaign("LOCKED_ARCHIVED")).toBe(false);
  });

  it("computes accurate period-over-period deltas across semester snapshots", () => {
    const sampleCurrentActs = [
      {
        activityId: "APO14.02.A1",
        objectiveId: "APO14" as const,
        domain: "APO" as const,
        objectiveName: "Managed Data",
        unitCodes: ["GRC"],
        unitLabel: "GRC",
        claimScore: 80,
        verifiedScore: 76,
        claimRating: "L" as const,
        verifiedRating: "L" as const,
        achievedLevel: 1 as const,
        targetLevel: 3 as const,
        designScore: 78,
        executionScore: 74.67,
      },
    ];

    const [prevCycle, currCycle] = buildBaselineAndCurrentSeedCampaigns({
      skepNumber: "SK-DIR/010/IX/2026",
      currentActivities: sampleCurrentActs,
      currentCapas: INITIAL_CAPA_SEED,
    });

    const prevSummary = summarizeCampaignMetrics(prevCycle.snapshot);
    const currSummary = summarizeCampaignMetrics(currCycle.snapshot);
    expect(currSummary.avgVerified).toBeGreaterThan(prevSummary.avgVerified);

    const rows = compareCampaignSnapshots(prevCycle, currCycle);
    expect(rows).toHaveLength(1);
    expect(rows[0].verifiedDelta).toBeCloseTo(11.5, 1);
  });
});
