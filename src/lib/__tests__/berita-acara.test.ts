import { describe, expect, it } from "vitest";
import { ACTIVE_ORG_PROFILE } from "@/config/active-profile";
import {
  computeBeritaAcaraSha256,
  formatOfficialBaNumber,
} from "../berita-acara";

describe("Official Berita Acara Numbering & SHA-256 Integrity Seal", () => {
  it("formats official Berita Acara document numbers dynamically with active governanceUnitCode", () => {
    const gov = ACTIVE_ORG_PROFILE.governanceUnitCode;
    const ops = ACTIVE_ORG_PROFILE.sampleOpsUnitCode;
    const baNo = formatOfficialBaNumber(4, ops.toLowerCase(), "2026-12-03");
    expect(baNo).toBe(`BA-GRC/004/${gov}-${ops}/XII/2026`);
  });

  it("produces deterministic 64-char SHA-256 integrity hashes that change if any score is altered", async () => {
    const basePayload = {
      baNumber: "BA-GRC/001/TEST/XII/2026",
      skepNumber: ACTIVE_ORG_PROFILE.primaryCharterNumber,
      unitCode: ACTIVE_ORG_PROFILE.sampleOpsUnitCode,
      assessorEmail: `gov@${ACTIVE_ORG_PROFILE.emailDomain}`,
      interviewDate: "2026-12-03",
      avgClaimScore: 86.5,
      avgVerifiedScore: 71.2,
      objectives: [
        {
          objectiveId: "DSS05",
          activityId: "DSS05.04.A1",
          domain: "DSS",
          objectiveName: "Managed Security Services",
          claimScore: 88,
          verifiedScore: 73.6,
          verifiedRating: "L",
          achievedLevel: 1,
          targetLevel: 3,
          level2Pct: 73.6,
          level3Pct: 40,
          level4Pct: 12,
          level5Pct: 5,
          checkedEvidences: ["User Access Review"],
          interviewNotes: "UAR kuartal 4 diverifikasi",
        },
      ],
    };

    const hash1 = await computeBeritaAcaraSha256(basePayload);
    const hash2 = await computeBeritaAcaraSha256(basePayload);
    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);

    const tampered = { ...basePayload, avgVerifiedScore: 95.0 };
    expect(await computeBeritaAcaraSha256(tampered)).not.toBe(hash1);
  });
});
