import { describe, expect, it } from "vitest";
import {
  computeBeritaAcaraSha256,
  formatOfficialBaNumber,
} from "../berita-acara";

describe("Official Berita Acara Numbering & SHA-256 Integrity Seal", () => {
  it("formats official Berita Acara document numbers with Roman months", () => {
    const baNo = formatOfficialBaNumber(4, "sec", "2026-12-03");
    expect(baNo).toBe("BA-GRC/004/GRC-SEC/XII/2026");

    const sepBa = formatOfficialBaNumber(1, "PKI", "2026-09-01");
    expect(sepBa).toBe("BA-GRC/001/GRC-PKI/IX/2026");
  });

  it("produces deterministic 64-char SHA-256 integrity hashes that change if any score is altered", async () => {
    const basePayload = {
      baNumber: "BA-GRC/001/GRC-SEC/XII/2026",
      skepNumber: "SK-DIR/010/IX/2026",
      unitCode: "SEC",
      assessorEmail: "grc@nusantaradigital.example",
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

    const tampered = {
      ...basePayload,
      avgVerifiedScore: 95.0,
    };
    const tamperedHash = await computeBeritaAcaraSha256(tampered);
    expect(tamperedHash).not.toBe(hash1);
  });
});
